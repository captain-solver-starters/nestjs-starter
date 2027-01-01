import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq } from 'drizzle-orm';
import { users, type User, UsersService } from '@/features/users';
import { EventEmitterService } from '@/shared/event-emitter';
import type { SignInDto } from './dto/sign-in.dto.js';
import type { SignUpDto } from './dto/sign-up.dto.js';
import { emailPasswordCredentials } from './entities/email-password-credential.entity.js';
import type { AuthPasswordDatabase } from './auth-password.relations.js';

@Injectable()
export class AuthPasswordService {
  constructor(
    @InjectDrizzle() private readonly db: AuthPasswordDatabase,
    private readonly usersService: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly eventEmitter: EventEmitterService,
  ) {}

  async signUp({ email, password, ...newUser }: SignUpDto): Promise<User> {
    const passwordHash = await this.passwordHasher.hash(password);

    const user = await this.db.transaction(async (tx) => {
      const createdUser = await this.usersService.create(newUser, tx);
      const created = await tx
        .insert(emailPasswordCredentials)
        .values({ userId: createdUser.id, email, passwordHash })
        .onConflictDoNothing({ target: emailPasswordCredentials.email })
        .returning({ userId: emailPasswordCredentials.userId });
      if (created.length === 0) {
        throw new ConflictException('Email already registered');
      }
      return createdUser;
    });

    this.eventEmitter.emit('auth-password.signed-up', { userId: user.id, email });
    return user;
  }

  async verifyCredentials({ email, password }: SignInDto): Promise<User> {
    const [account] = await this.db
      .select({
        user: users,
        passwordHash: emailPasswordCredentials.passwordHash,
      })
      .from(emailPasswordCredentials)
      .innerJoin(users, eq(users.id, emailPasswordCredentials.userId))
      .where(eq(emailPasswordCredentials.email, email));
    const valid = await this.passwordHasher.verify(password, account?.passwordHash);

    if (!valid || !account) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (this.passwordHasher.needsRehash(account.passwordHash)) {
      await this.replacePasswordHash(account.user.id, account.passwordHash, await this.passwordHasher.hash(password));
    }
    return account.user;
  }

  private async replacePasswordHash(userId: string, currentHash: string, newHash: string): Promise<void> {
    await this.db
      .update(emailPasswordCredentials)
      .set({ passwordHash: newHash })
      .where(and(eq(emailPasswordCredentials.userId, userId), eq(emailPasswordCredentials.passwordHash, currentHash)));
  }
}

import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Put,
  Query,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { AuthenticationGuard } from '@nestjs/authentication';
import { AuthorizationGuard, Can } from '@nestjs/authorization';
import { CurrentFullUser } from '@/features/auth';
import {
  type RoleName,
  RolesService,
  type UserWithRoles,
  UsersService,
} from '@/features/users';
import { listUsersSchema, type ListUsersDto } from './dto/list-users.dto.js';
import { updateUserSchema, type UpdateUserDto } from './dto/update-user.dto.js';
import { roleNameSchema, userIdSchema } from './dto/user-params.dto.js';
import { UsersPolicy } from './users.policy.js';

@Controller('users')
@UseGuards(AuthenticationGuard, AuthorizationGuard)
@Can(UsersPolicy, 'manage')
@UsePipes(StandardSchemaValidationPipe)
export class UsersApiController {
  constructor(
    private readonly usersService: UsersService,
    private readonly rolesService: RolesService,
  ) {}

  @Get()
  findMany(
    @Query({ schema: listUsersSchema }) page: ListUsersDto,
  ): Promise<{ items: UserWithRoles[]; total: number }> {
    return this.usersService.findMany(page);
  }

  @Get(':id')
  async findOne(
    @Param('id', { schema: userIdSchema }) id: string,
  ): Promise<UserWithRoles> {
    return this.orNotFound(await this.usersService.findById(id));
  }

  @Patch(':id')
  async update(
    @Param('id', { schema: userIdSchema }) id: string,
    @Body({ schema: updateUserSchema }) changes: UpdateUserDto,
  ): Promise<UserWithRoles> {
    return this.orNotFound(await this.usersService.update(id, changes));
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Param('id', { schema: userIdSchema }) id: string,
    @CurrentFullUser() currentUser: UserWithRoles,
  ): Promise<void> {
    if (id === currentUser.id) {
      throw new ForbiddenException('You cannot delete yourself');
    }
    this.orNotFound((await this.usersService.delete(id)) || undefined);
  }

  @Put(':id/roles/:role')
  async assignRole(
    @Param('id', { schema: userIdSchema }) id: string,
    @Param('role', { schema: roleNameSchema }) role: RoleName,
  ): Promise<UserWithRoles> {
    await this.rolesService.assign(id, role);
    return this.orNotFound(await this.usersService.findById(id));
  }

  @Delete(':id/roles/:role')
  async revokeRole(
    @Param('id', { schema: userIdSchema }) id: string,
    @Param('role', { schema: roleNameSchema }) role: RoleName,
    @CurrentFullUser() currentUser: UserWithRoles,
  ): Promise<UserWithRoles> {
    if (id === currentUser.id) {
      throw new ForbiddenException('You cannot revoke your own roles');
    }
    await this.rolesService.revoke(id, role);
    return this.orNotFound(await this.usersService.findById(id));
  }

  private orNotFound<T>(value: T | undefined): T {
    if (value === undefined) {
      throw new NotFoundException('User not found');
    }
    return value;
  }
}

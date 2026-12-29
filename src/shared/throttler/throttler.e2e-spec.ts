import {
  Controller,
  Get,
  HttpCode,
  Module,
  Post,
  UseGuards,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  defaultThrottler,
  type ThrottlerDefinition,
} from './throttler.config.js';
import { UseThrottle } from './throttler.decorator.js';
import { ThrottlerModule } from './throttler.module.js';

const tracked: ThrottlerDefinition = {
  key: 'tracked',
  getLimits: () => ({ limit: 1, ttlSeconds: 60 }),
  trackBy: 'id',
};

const separate: ThrottlerDefinition = {
  getLimits: () => ({ limit: 1, ttlSeconds: 60 }),
};
const shared: ThrottlerDefinition = {
  key: 'shared',
  getLimits: () => ({ limit: 1, ttlSeconds: 60 }),
};

const createTwin = (path: string) => {
  @Controller(path)
  @UseGuards(ThrottlerGuard)
  class TwinController {
    @UseThrottle([separate])
    @Get('separate')
    useSeparate() {}

    @UseThrottle([shared])
    @Get('shared')
    useShared() {}
  }
  return TwinController;
};

@Module({
  imports: [ThrottlerModule],
  controllers: [createTwin('twin-a'), createTwin('twin-b')],
})
class TwinModule {}

@Controller('first')
@UseGuards(ThrottlerGuard)
class FirstController {
  @Get('default')
  useDefault() {}

  @UseThrottle([{ getLimits: () => ({ limit: 1, ttlSeconds: 60 }) }])
  @Get('strict')
  useStrict() {}

  @UseThrottle([tracked])
  @Post('tracked')
  @HttpCode(200)
  useTracked() {}

  @UseThrottle([tracked])
  @Post('tracked-too')
  @HttpCode(200)
  useTrackedToo() {}
}

@Module({
  imports: [ThrottlerModule],
  controllers: [FirstController],
})
class FirstModule {}

@Controller('second')
@UseGuards(ThrottlerGuard)
class SecondController {
  @Get('default')
  useDefault() {}

  @UseThrottle([
    {
      getLimits: () => ({
        limit: Number(process.env.TEST_LIMIT),
        ttlSeconds: 60,
      }),
    },
  ])
  @Get('from-env')
  useFromEnv() {}

  @UseThrottle([
    { getLimits: () => ({ limit: 100, ttlSeconds: 60 }) },
    defaultThrottler,
  ])
  @Get('combined')
  useCombined() {}
}

@Module({
  imports: [ThrottlerModule],
  controllers: [SecondController],
})
class SecondModule {}

@Controller('third')
@UseThrottle([{ getLimits: () => ({ limit: 2, ttlSeconds: 60 }) }])
@UseGuards(ThrottlerGuard)
class ThirdController {
  @Get()
  useController() {}
}

@Module({
  imports: [ThrottlerModule],
  controllers: [ThirdController],
})
class ThirdModule {}

describe('ThrottlerModule (e2e)', () => {
  let app: INestApplication<App>;

  const start = async (trustProxy?: string) => {
    vi.stubEnv('TRUST_PROXY', trustProxy);
    const moduleFixture = await Test.createTestingModule({
      imports: [FirstModule, SecondModule, ThirdModule, TwinModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  };

  const send = async (path: string, count: number) => {
    const statuses: number[] = [];
    for (let i = 0; i < count; i++) {
      const response = await request(app.getHttpServer()).get(path);
      statuses.push(response.status);
    }
    return statuses;
  };

  beforeEach(async () => {
    vi.stubEnv('THROTTLER_DEFAULT_LIMIT', '3');
    vi.stubEnv('THROTTLER_DEFAULT_TTL_SECONDS', '60');
    vi.stubEnv('TEST_LIMIT', '2');
    await start('0');
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app?.close();
  });

  it.each(['/first/default', '/second/default', '/second/combined'])(
    'applies the default limit to %s',
    async (path) => {
      await expect(send(path, 4)).resolves.toEqual([200, 200, 200, 429]);
    },
  );

  it('applies limits described on a route or a controller', async () => {
    await expect(send('/first/strict', 2)).resolves.toEqual([200, 429]);
    await expect(send('/second/from-env', 3)).resolves.toEqual([200, 200, 429]);
    await expect(send('/third', 3)).resolves.toEqual([200, 200, 429]);
  });

  it('stops the startup when a limit is invalid', async () => {
    vi.stubEnv('TEST_LIMIT', undefined);

    await expect(
      Test.createTestingModule({ imports: [SecondModule] }).compile(),
    ).rejects.toThrow('limit');
  });

  it('counts every route separately without a key', async () => {
    await expect(send('/twin-a/separate', 2)).resolves.toEqual([200, 429]);
    await expect(send('/twin-b/separate', 2)).resolves.toEqual([200, 429]);
  });

  it('counts routes with the same key together', async () => {
    await expect(send('/twin-a/shared', 1)).resolves.toEqual([200]);
    await expect(send('/twin-b/shared', 1)).resolves.toEqual([429]);
  });

  it('counts by the tracked field across routes', async () => {
    const post = async (path: string, body: object) =>
      (await request(app.getHttpServer()).post(path).send(body)).status;

    await expect(post('/first/tracked', { id: 'a' })).resolves.toBe(200);
    await expect(post('/first/tracked-too', { id: 'A ' })).resolves.toBe(429);
    await expect(post('/first/tracked', { id: 'b' })).resolves.toBe(200);
  });

  it('counts IPv6 addresses of one subnet together by the tracked field', async () => {
    await app.close();
    await start('loopback');
    const postFrom = async (ip: string) =>
      (
        await request(app.getHttpServer())
          .post('/first/tracked')
          .set('X-Forwarded-For', ip)
          .send({ id: 'a' })
      ).status;

    await expect(postFrom('2001:db8:0:1::1')).resolves.toBe(200);
    await expect(postFrom('2001:db8:0:1::2')).resolves.toBe(429);
    await expect(postFrom('2001:db8:0:2::1')).resolves.toBe(200);
  });

  it('does not limit by address when the proxy setting is unknown', async () => {
    await app.close();
    await start();

    await expect(send('/first/default', 4)).resolves.toEqual([
      200, 200, 200, 200,
    ]);
    await expect(send('/first/strict', 2)).resolves.toEqual([200, 200]);
    await expect(send('/twin-a/shared', 2)).resolves.toEqual([200, 200]);
  });

  it('counts only by the tracked field when the proxy setting is unknown', async () => {
    await app.close();
    await start();
    const post = async (id: string) =>
      (
        await request(app.getHttpServer())
          .post('/first/tracked')
          .set('X-Forwarded-For', '203.0.113.7')
          .send({ id })
      ).status;

    await expect(post('a')).resolves.toBe(200);
    await expect(post('a')).resolves.toBe(429);
    await expect(post('b')).resolves.toBe(200);
  });

  it('skips a tracked limit without the field', async () => {
    const post = async () =>
      (await request(app.getHttpServer()).post('/first/tracked').send({}))
        .status;

    await expect(post()).resolves.toBe(200);
    await expect(post()).resolves.toBe(200);
  });
});

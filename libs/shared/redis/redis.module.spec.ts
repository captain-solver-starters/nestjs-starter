import type { Redis } from 'ioredis';
import { RedisModule } from './redis.module.js';

function createRedis(status: string) {
  return { status, quit: vi.fn(), disconnect: vi.fn() };
}

describe('RedisModule', () => {
  it('quits gracefully when the connection is ready', async () => {
    const redis = createRedis('ready');

    await new RedisModule(redis as unknown as Redis).onApplicationShutdown();

    expect(redis.quit).toHaveBeenCalledOnce();
    expect(redis.disconnect).not.toHaveBeenCalled();
  });

  it('disconnects without waiting when redis is unavailable', async () => {
    const redis = createRedis('reconnecting');

    await new RedisModule(redis as unknown as Redis).onApplicationShutdown();

    expect(redis.disconnect).toHaveBeenCalledOnce();
    expect(redis.quit).not.toHaveBeenCalled();
  });
});

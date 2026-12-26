import { appConfig } from './app.config.js';

describe('appConfig', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps environment variables', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('PORT', '3001');

    expect(appConfig()).toEqual({ nodeEnv: 'production', port: 3001 });
  });

  it('rejects invalid environment variables', () => {
    vi.stubEnv('PORT', 'invalid');

    expect(() => appConfig()).toThrow('PORT');
  });
});

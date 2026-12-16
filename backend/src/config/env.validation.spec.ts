import { NodeEnv, validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  const validEnv = {
    DATABASE_URL: 'mysql://user:pass@localhost:3307/task_manager',
    CORS_ORIGIN: 'http://localhost:5173',
  };

  it('accepts a valid config and applies defaults', () => {
    const env = validateEnv(validEnv);

    expect(env.NODE_ENV).toBe(NodeEnv.Development);
    expect(env.PORT).toBe(3000);
    expect(env.DATABASE_URL).toBe(validEnv.DATABASE_URL);
  });

  it('converts PORT from string to number', () => {
    expect(validateEnv({ ...validEnv, PORT: '4000' }).PORT).toBe(4000);
  });

  it.each([
    ['DATABASE_URL missing', { CORS_ORIGIN: validEnv.CORS_ORIGIN }, 'DATABASE_URL'],
    ['DATABASE_URL not mysql', { ...validEnv, DATABASE_URL: 'postgres://u:p@localhost/db' }, 'DATABASE_URL'],
    ['CORS_ORIGIN missing', { DATABASE_URL: validEnv.DATABASE_URL }, 'CORS_ORIGIN'],
    ['PORT not a number', { ...validEnv, PORT: 'abc' }, 'PORT'],
    ['PORT out of range', { ...validEnv, PORT: '70000' }, 'PORT'],
    ['unknown NODE_ENV', { ...validEnv, NODE_ENV: 'staging' }, 'NODE_ENV'],
  ])('rejects config when %s', (_case, env, failingKey) => {
    expect(() => validateEnv(env)).toThrow(failingKey);
  });
});

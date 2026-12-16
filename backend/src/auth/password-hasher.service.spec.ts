import { BCRYPT_COST, PasswordHasher } from './password-hasher.service.js';

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher();

  it('produces a bcrypt hash with the configured cost, not the plain password', async () => {
    const hash = await hasher.hash('Secret#123');

    expect(hash).not.toContain('Secret#123');
    expect(hash).toMatch(new RegExp(`^\\$2[aby]\\$${BCRYPT_COST}\\$`));
  });

  it('salts every hash (same password, different hashes)', async () => {
    const [a, b] = await Promise.all([hasher.hash('Secret#123'), hasher.hash('Secret#123')]);

    expect(a).not.toBe(b);
  });

  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hasher.hash('Secret#123');

    await expect(hasher.verify('Secret#123', hash)).resolves.toBe(true);
    await expect(hasher.verify('Secret#124', hash)).resolves.toBe(false);
  });

  it('verifyAgainstDummy always returns false', async () => {
    await expect(hasher.verifyAgainstDummy('anything')).resolves.toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { signInSchema, signUpSchema } from './schemas';

const valid = { fullName: 'Jane Doe', email: 'jane@example.com', password: 'Secret#123' };

function passwordErrors(password: string): string[] {
  const result = signUpSchema.safeParse({ ...valid, password });
  return result.success
    ? []
    : result.error.issues.filter((i) => i.path[0] === 'password').map((i) => i.message);
}

describe('signUpSchema', () => {
  it('accepts a valid body and trims name and email', () => {
    const result = signUpSchema.parse({ ...valid, fullName: '  Jane Doe ', email: ' jane@example.com ' });

    expect(result).toEqual(valid);
  });

  it('does not trim the password', () => {
    expect(signUpSchema.parse({ ...valid, password: ' Secret#123 ' }).password).toBe(' Secret#123 ');
  });

  // Same cases as the backend's auth-dto.spec.ts.
  it.each([
    ['too short', 'Ab#1', 'Password must be at least 8 characters'],
    ['no letter', '12345678#', 'Password must contain a letter'],
    ['no number', 'Abcdefgh#', 'Password must contain a number'],
    ['no special character', 'Abcdefgh1', 'Password must contain a special character'],
    ['whitespace is not a special character', 'Abcd efgh1', 'Password must contain a special character'],
    ['longer than 64 characters', 'Aa1#'.repeat(17), 'Password must be at most 64 characters'],
    ['over 72 bytes though under 64 characters', 'A1#' + '😀'.repeat(18), 'Password is too long'],
  ])('rejects a password that is %s', (_case, password, expected) => {
    expect(passwordErrors(password)).toContain(expected);
  });

  it('reports every broken rule at once', () => {
    expect(passwordErrors('onlyletters')).toEqual([
      'Password must contain a number',
      'Password must contain a special character',
    ]);
  });

  it('counts an emoji as one character, like the API', () => {
    // 4 emoji are 8 UTF-16 code units but only 4 characters: too short for the API.
    expect(passwordErrors('a1😀😀😀😀')).toContain('Password must be at least 8 characters');
  });

  it('accepts non-Latin letters and numbers', () => {
    expect(passwordErrors('كلمةسر#١٢٣')).toEqual([]);
  });

  it('requires a full name and a valid email', () => {
    const result = signUpSchema.safeParse({ ...valid, fullName: '   ', email: 'nope' });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.message)).toEqual([
      'Full name is required',
      'Enter a valid email address',
    ]);
  });
});

describe('signInSchema', () => {
  it('does not apply the sign-up password rules', () => {
    expect(signInSchema.safeParse({ email: valid.email, password: 'weak' }).success).toBe(true);
  });

  it('requires an email and a password', () => {
    const result = signInSchema.safeParse({ email: '', password: '' });

    expect(result.error?.issues.map((i) => i.message)).toEqual([
      'Email is required',
      'Password is required',
    ]);
  });
});

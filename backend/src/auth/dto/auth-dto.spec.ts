import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { SigninDto } from './signin.dto.js';
import { SignupDto } from './signup.dto.js';

// Same options as the global pipe in app.setup.ts.
const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });

async function validate<T>(dto: new () => T, body: unknown): Promise<T> {
  return pipe.transform(body, { type: 'body', metatype: dto }) as Promise<T>;
}

async function errorsFor(dto: new () => unknown, body: unknown): Promise<string[]> {
  try {
    await validate(dto, body);
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { message: string[] }).message;
    }
    throw error;
  }
  return [];
}

describe('SignupDto', () => {
  const valid = { email: 'jane@example.com', fullName: 'Jane Doe', password: 'Secret#123' };

  it('accepts a valid body and normalises email and name', async () => {
    const dto = await validate(SignupDto, {
      ...valid,
      email: '  Jane@Example.COM ',
      fullName: '  Jane Doe  ',
    });

    expect(dto.email).toBe('jane@example.com');
    expect(dto.fullName).toBe('Jane Doe');
  });

  it('does not trim the password', async () => {
    const dto = await validate(SignupDto, { ...valid, password: ' Secret#123 ' });

    expect(dto.password).toBe(' Secret#123 ');
  });

  it.each([
    ['too short', 'Ab#1', 'password must be at least 8 characters long'],
    ['no letter', '12345678#', 'password must contain at least one letter'],
    ['no number', 'Abcdefgh#', 'password must contain at least one number'],
    ['no special character', 'Abcdefgh1', 'password must contain at least one special character'],
    ['whitespace is not a special character', 'Abcd efgh1', 'password must contain at least one special character'],
    ['longer than 64 characters', 'Aa1#'.repeat(17), 'password must be at most 64 characters long'],
    ['over 72 bytes (bcrypt limit) though under 64 characters', 'A1#' + '😀'.repeat(18), 'password is too long'],
  ])('rejects a password that is %s', async (_case, password, expected) => {
    expect(await errorsFor(SignupDto, { ...valid, password })).toContain(expected);
  });

  it('reports every broken password rule at once, not just one', async () => {
    expect(await errorsFor(SignupDto, { ...valid, password: 'onlyletters' })).toEqual(
      expect.arrayContaining([
        'password must contain at least one number',
        'password must contain at least one special character',
      ]),
    );
    expect(await errorsFor(SignupDto, { ...valid, password: '########' })).toEqual(
      expect.arrayContaining([
        'password must contain at least one letter',
        'password must contain at least one number',
      ]),
    );
  });

  it('accepts non-Latin letters', async () => {
    await expect(validate(SignupDto, { ...valid, password: 'كلمةسر#123' })).resolves.toBeDefined();
  });

  it('rejects a whitespace-only full name', async () => {
    expect(await errorsFor(SignupDto, { ...valid, fullName: '   ' })).toContain(
      'fullName must not be empty',
    );
  });

  it('rejects an invalid email', async () => {
    expect(await errorsFor(SignupDto, { ...valid, email: 'not-an-email' })).toContain(
      'email must be a valid email address',
    );
  });

  it('rejects unknown fields (no mass assignment)', async () => {
    const errors = await errorsFor(SignupDto, { ...valid, id: 'x', passwordHash: 'y' });

    expect(errors).toEqual(
      expect.arrayContaining(['property id should not exist', 'property passwordHash should not exist']),
    );
  });

  it('rejects non-string values', async () => {
    const errors = await errorsFor(SignupDto, { email: 42, fullName: ['a'], password: {} });

    expect(errors.length).toBeGreaterThanOrEqual(3);
  });
});

describe('SigninDto', () => {
  it('normalises the email', async () => {
    const dto = await validate(SigninDto, { email: ' Jane@Example.com', password: 'whatever' });

    expect(dto.email).toBe('jane@example.com');
  });

  it('does not apply the signup password rules', async () => {
    await expect(
      validate(SigninDto, { email: 'jane@example.com', password: 'short' }),
    ).resolves.toBeDefined();
  });

  it('requires a password', async () => {
    expect(await errorsFor(SigninDto, { email: 'jane@example.com', password: '' })).toContain(
      'password should not be empty',
    );
  });
});

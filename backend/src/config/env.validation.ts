import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsString,
  IsUrl,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

/**
 * Env values are strings, and Boolean("false") is true. Only the exact strings
 * "true"/"false" are accepted; anything else is left as-is so @IsBoolean rejects it.
 */
const parseBoolean = ({ obj, key }: { obj: Record<string, unknown>; key: string }): unknown => {
  const raw = obj[key];
  if (raw === undefined) return undefined;
  if (raw === 'true' || raw === true) return true;
  if (raw === 'false' || raw === false) return false;
  return raw;
};

export enum NodeEnv {
  Development = 'development',
  Production = 'production',
  Test = 'test',
}

/**
 * Every environment variable the app reads, with its rules.
 * The app refuses to start if any of them is missing or invalid, so a
 * misconfiguration fails loudly at boot instead of at the first request.
 */
export class EnvironmentVariables {
  @IsEnum(NodeEnv)
  NODE_ENV: NodeEnv = NodeEnv.Development;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsUrl({ protocols: ['mysql'], require_protocol: true, require_tld: false })
  DATABASE_URL: string;

  /** The single frontend origin allowed to call the API with credentials (cookies). */
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true, require_tld: false })
  CORS_ORIGIN: string;

  /** HMAC key for signing JWTs (HS256). 32+ characters = at least 256 bits if random. */
  @IsString()
  @MinLength(32, { message: 'JWT_SECRET must be at least 32 characters long' })
  JWT_SECRET: string;

  /** Lifetime of the access token and its cookie. Default 1 hour; max 1 day. */
  @IsInt()
  @Min(60)
  @Max(86400)
  JWT_EXPIRES_IN_SECONDS: number = 3600;

  /**
   * Send the auth cookie only over HTTPS. Keep true in any deployed environment.
   * Set to false only for local HTTP development (see .env.example).
   */
  @Transform(parseBoolean)
  @IsBoolean()
  COOKIE_SECURE: boolean = true;
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, config, {
    // Env values are always strings; this converts e.g. PORT "3000" to 3000.
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });

  if (errors.length > 0) {
    const details = errors
      .map((error) => `${error.property}: ${Object.values(error.constraints ?? {}).join(', ')}`)
      .join('\n  ');
    throw new Error(`Invalid environment configuration:\n  ${details}`);
  }
  return validated;
}

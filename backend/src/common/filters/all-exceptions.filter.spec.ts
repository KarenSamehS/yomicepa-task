import { ArgumentsHost, BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { AllExceptionsFilter, ErrorResponseBody } from './all-exceptions.filter.js';

function createHost() {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ method: 'GET', originalUrl: '/api/things/1' }),
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;
  const body = () => json.mock.calls[0][0] as ErrorResponseBody;
  return { host, status, body };
}

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('db error', { code, clientVersion: 'test' });
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();
  let loggerError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    loggerError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps the status and message of an HttpException', () => {
    const { host, status, body } = createHost();

    filter.catch(new NotFoundException('Task not found'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(body()).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
      message: 'Task not found',
      path: '/api/things/1',
    });
    expect(() => new Date(body().timestamp).toISOString()).not.toThrow();
  });

  it('keeps the list of messages of a validation error', () => {
    const { host, body } = createHost();

    filter.catch(new BadRequestException(['title should not be empty', 'x is not allowed']), host);

    expect(body().statusCode).toBe(400);
    expect(body().message).toEqual(['title should not be empty', 'x is not allowed']);
  });

  it('maps Prisma unique-constraint errors (P2002) to 409', () => {
    const { host, status } = createHost();

    filter.catch(prismaError('P2002'), host);

    expect(status).toHaveBeenCalledWith(409);
  });

  it('maps Prisma record-not-found errors (P2025) to 404', () => {
    const { host, status } = createHost();

    filter.catch(prismaError('P2025'), host);

    expect(status).toHaveBeenCalledWith(404);
  });

  it('hides the details of unexpected errors behind a generic 500, and logs them', () => {
    const { host, status, body } = createHost();

    filter.catch(new Error('connection string mysql://user:secret@db leaked'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(body().message).toBe('Internal server error');
    expect(JSON.stringify(body())).not.toContain('secret');
    expect(loggerError).toHaveBeenCalled();
  });

  it('treats unmapped Prisma errors as 500', () => {
    const { host, status } = createHost();

    filter.catch(prismaError('P1001'), host);

    expect(status).toHaveBeenCalledWith(500);
  });
});

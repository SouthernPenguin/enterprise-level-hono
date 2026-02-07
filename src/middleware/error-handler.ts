import type { Context, Next } from 'hono';

import { createChildLogger } from '../lib/logger.js';
import { AppError } from '../utils/errors.js';

const log = createChildLogger('error-handler');

interface ErrorResponse {
  error: string;
  code?: string;
  details?: unknown;
  stack?: string;
}

export async function errorHandler(err: Error, c: Context): Promise<Response> {
  const isDev = process.env.NODE_ENV === 'development';

  log.error({ err, path: c.req.path, method: c.req.method }, 'Request error');

  if (err instanceof AppError) {
    const response: ErrorResponse = {
      error: err.message,
      code: err.code,
    };

    if (isDev) {
      response.stack = err.stack;
    }

    return c.json(response, err.statusCode as 400 | 401 | 403 | 404 | 500);
  }

  // Handle Zod validation errors
  if (err.name === 'ZodError') {
    return c.json(
      {
        error: '请求参数验证失败',
        code: 'VALIDATION_ERROR',
        details: (err as unknown as { errors: unknown }).errors,
      },
      400
    );
  }

  // Handle Prisma errors
  if (err.name === 'PrismaClientKnownRequestError') {
    const prismaError = err as { code: string };
    if (prismaError.code === 'P2002') {
      return c.json(
        {
          error: '数据已存在',
          code: 'DUPLICATE_ENTRY',
        },
        409
      );
    }
    if (prismaError.code === 'P2025') {
      return c.json(
        {
          error: '数据不存在',
          code: 'NOT_FOUND',
        },
        404
      );
    }
  }

  // Default error response
  const response: ErrorResponse = {
    error: isDev ? err.message : '服务器内部错误',
    code: 'INTERNAL_ERROR',
  };

  if (isDev) {
    response.stack = err.stack;
  }

  return c.json(response, 500);
}

// Request logging middleware
export async function requestLogger(c: Context, next: Next): Promise<void> {
  const start = Date.now();
  const log = createChildLogger('http');

  await next();

  const duration = Date.now() - start;
  const status = c.res.status;

  const logData = {
    method: c.req.method,
    path: c.req.path,
    status,
    duration: `${duration}ms`,
  };

  if (status >= 500) {
    log.error(logData, 'Request completed with error');
  } else if (status >= 400) {
    log.warn(logData, 'Request completed with client error');
  } else {
    log.info(logData, 'Request completed');
  }
}

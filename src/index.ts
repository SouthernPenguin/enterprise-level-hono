import { serve } from '@hono/node-server';
import { swaggerUI } from '@hono/swagger-ui';
import { OpenAPIHono } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import { prettyJSON } from 'hono/pretty-json';
import { secureHeaders } from 'hono/secure-headers';
import { timing } from 'hono/timing';

import { config } from './config/index.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/prisma.js';
import { redis } from './lib/redis.js';
import { errorHandler, requestLogger } from './middleware/error-handler.js';
import { HealthResponseSchema } from './openapi/schemas.js';
import authRoutes from './routes/auth.js';
import todoRoutes from './routes/todos.js';

const app = new OpenAPIHono();

// Security headers
app.use('*', secureHeaders());

// Timing header for debugging
if (config.isDev) {
  app.use('*', timing());
}

// Request logging
app.use('*', requestLogger);

// CORS
app.use(
  '*',
  cors({
    origin: config.isDev ? '*' : ['https://your-domain.com'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
    credentials: true,
  })
);

// Pretty JSON in development
if (config.isDev) {
  app.use('*', prettyJSON());
}

// Root endpoint
app.get('/', (c) => {
  return c.json({
    name: 'Hono API Server',
    version: '1.0.0',
    environment: config.nodeEnv,
    docs: '/docs',
    openapi: '/openapi.json',
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      todos: '/api/todos',
    },
  });
});

// Health check with OpenAPI
app.openapi(
  {
    method: 'get',
    path: '/health',
    tags: ['系统'],
    summary: '健康检查',
    description: '检查服务器、数据库和 Redis 的健康状态',
    responses: {
      200: {
        content: {
          'application/json': {
            schema: HealthResponseSchema,
          },
        },
        description: '服务健康',
      },
      503: {
        content: {
          'application/json': {
            schema: HealthResponseSchema,
          },
        },
        description: '服务不健康',
      },
    },
  },
  async (c) => {
    const checks: Record<string, 'ok' | 'error'> = {
      server: 'ok',
      database: 'ok',
      redis: 'ok',
    };

    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      checks.database = 'error';
    }

    try {
      await redis.ping();
    } catch {
      checks.redis = 'error';
    }

    const allHealthy = Object.values(checks).every((status) => status === 'ok');

    return c.json(
      {
        status: allHealthy ? 'healthy' : 'unhealthy',
        timestamp: new Date().toISOString(),
        checks,
      },
      allHealthy ? 200 : 503
    );
  }
);

// API Routes
app.route('/api/auth', authRoutes);
app.route('/api/todos', todoRoutes);

// OpenAPI documentation
app.doc('/openapi.json', {
  openapi: '3.1.0',
  info: {
    title: 'Hono API',
    version: '1.0.0',
    description: '基于 Hono.js 的后端 API 服务，包含用户认证和 Todo 管理功能',
    contact: {
      name: 'API Support',
      email: 'support@example.com',
    },
    license: {
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    },
  },
  servers: [
    {
      url: config.isDev ? 'http://localhost:3000' : 'https://api.example.com',
      description: config.isDev ? '开发环境' : '生产环境',
    },
  ],
  tags: [
    { name: '系统', description: '系统相关接口' },
    { name: '认证', description: '用户认证相关接口' },
    { name: 'Todo', description: 'Todo 管理相关接口' },
  ],
  security: [{ Bearer: [] }],
});

// Register security scheme
app.openAPIRegistry.registerComponent('securitySchemes', 'Bearer', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
  description: '使用 JWT Token 进行认证，在登录或注册后获取',
});

// Swagger UI
app.get(
  '/docs',
  swaggerUI({
    url: '/openapi.json',
    persistAuthorization: true,
  })
);

// Scalar API Reference (alternative to Swagger UI)
app.get('/scalar', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>API Reference</title>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        <script id="api-reference" data-url="/openapi.json"></script>
        <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
      </body>
    </html>
  `);
});

// 404 handler
app.notFound((c) => {
  return c.json(
    {
      error: '接口不存在',
      code: 'NOT_FOUND',
      path: c.req.path,
    },
    404
  );
});

// Error handler
app.onError(errorHandler);

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  try {
    await prisma.$disconnect();
    logger.info('Database disconnected');

    await redis.quit();
    logger.info('Redis disconnected');

    process.exit(0);
  } catch (error) {
    logger.error(error, 'Error during shutdown');
    process.exit(1);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
logger.info(`Starting server on port ${config.port}...`);

serve(
  {
    fetch: app.fetch,
    port: config.port,
  },
  (info) => {
    logger.info(`Server is running on http://localhost:${info.port}`);
    logger.info(`Environment: ${config.nodeEnv}`);
    logger.info(`API Docs: http://localhost:${info.port}/docs`);
    logger.info(`OpenAPI JSON: http://localhost:${info.port}/openapi.json`);
  }
);

export default app;

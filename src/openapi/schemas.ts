import { z } from '@hono/zod-openapi';

// Common schemas
export const ErrorSchema = z
  .object({
    error: z.string().openapi({ example: '错误信息' }),
    code: z.string().optional().openapi({ example: 'ERROR_CODE' }),
  })
  .openapi('Error');

export const MessageSchema = z
  .object({
    message: z.string().openapi({ example: '操作成功' }),
  })
  .openapi('Message');

// User schemas
export const UserSchema = z
  .object({
    id: z.string().openapi({ example: 'clx1234567890' }),
    email: z.string().email().openapi({ example: 'user@example.com' }),
    name: z.string().nullable().openapi({ example: 'John Doe' }),
    createdAt: z.string().datetime().openapi({ example: '2024-01-01T00:00:00.000Z' }),
    updatedAt: z.string().datetime().openapi({ example: '2024-01-01T00:00:00.000Z' }),
  })
  .openapi('User');

export const RegisterInputSchema = z
  .object({
    email: z.string().email().openapi({ example: 'user@example.com' }),
    password: z.string().min(6).openapi({ example: 'password123' }),
    name: z.string().optional().openapi({ example: 'John Doe' }),
  })
  .openapi('RegisterInput');

export const LoginInputSchema = z
  .object({
    email: z.string().email().openapi({ example: 'user@example.com' }),
    password: z.string().min(1).openapi({ example: 'password123' }),
  })
  .openapi('LoginInput');

export const AuthResponseSchema = z
  .object({
    message: z.string().openapi({ example: '登录成功' }),
    user: UserSchema,
    token: z.string().openapi({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }),
  })
  .openapi('AuthResponse');

export const UserResponseSchema = z
  .object({
    user: UserSchema,
  })
  .openapi('UserResponse');

// Todo schemas
export const TodoSchema = z
  .object({
    id: z.string().openapi({ example: 'clx1234567890' }),
    title: z.string().openapi({ example: '学习 Hono.js' }),
    description: z.string().nullable().openapi({ example: '了解框架基本用法' }),
    completed: z.boolean().openapi({ example: false }),
    createdAt: z.string().datetime().openapi({ example: '2024-01-01T00:00:00.000Z' }),
    updatedAt: z.string().datetime().openapi({ example: '2024-01-01T00:00:00.000Z' }),
    userId: z.string().openapi({ example: 'clx1234567890' }),
  })
  .openapi('Todo');

export const CreateTodoInputSchema = z
  .object({
    title: z.string().min(1).max(200).openapi({ example: '学习 Hono.js' }),
    description: z.string().max(1000).optional().openapi({ example: '了解框架基本用法' }),
  })
  .openapi('CreateTodoInput');

export const UpdateTodoInputSchema = z
  .object({
    title: z.string().min(1).max(200).optional().openapi({ example: '学习 Hono.js' }),
    description: z.string().max(1000).optional().openapi({ example: '了解框架基本用法' }),
    completed: z.boolean().optional().openapi({ example: true }),
  })
  .openapi('UpdateTodoInput');

export const TodoResponseSchema = z
  .object({
    message: z.string().optional().openapi({ example: '创建成功' }),
    todo: TodoSchema,
  })
  .openapi('TodoResponse');

export const TodoListResponseSchema = z
  .object({
    todos: z.array(TodoSchema),
    pagination: z.object({
      page: z.number().openapi({ example: 1 }),
      limit: z.number().openapi({ example: 10 }),
      total: z.number().openapi({ example: 100 }),
      totalPages: z.number().openapi({ example: 10 }),
    }),
  })
  .openapi('TodoListResponse');

// Health check schemas
export const HealthResponseSchema = z
  .object({
    status: z.enum(['healthy', 'unhealthy']).openapi({ example: 'healthy' }),
    timestamp: z.string().datetime().openapi({ example: '2024-01-01T00:00:00.000Z' }),
    checks: z.object({
      server: z.enum(['ok', 'error']).openapi({ example: 'ok' }),
      database: z.enum(['ok', 'error']).openapi({ example: 'ok' }),
      redis: z.enum(['ok', 'error']).openapi({ example: 'ok' }),
    }),
  })
  .openapi('HealthResponse');

// Parameter schemas
export const IdParamSchema = z.object({
  id: z.string().openapi({ param: { name: 'id', in: 'path' }, example: 'clx1234567890' }),
});

export const TodoQuerySchema = z.object({
  completed: z.string().optional().openapi({ param: { name: 'completed', in: 'query' }, example: 'true' }),
  page: z.string().optional().openapi({ param: { name: 'page', in: 'query' }, example: '1' }),
  limit: z.string().optional().openapi({ param: { name: 'limit', in: 'query' }, example: '10' }),
});

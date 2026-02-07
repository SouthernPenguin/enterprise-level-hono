import { OpenAPIHono, createRoute } from '@hono/zod-openapi';
import bcrypt from 'bcryptjs';

import { prisma } from '../lib/prisma.js';
import { signToken, getTokenExpirationSeconds } from '../lib/jwt.js';
import { tokenBlacklist } from '../lib/redis.js';
import { authMiddleware } from '../middleware/auth.js';
import {
  RegisterInputSchema,
  LoginInputSchema,
  AuthResponseSchema,
  UserResponseSchema,
  MessageSchema,
  ErrorSchema,
} from '../openapi/schemas.js';
import type { SafeUser } from '../types/index.js';

const auth = new OpenAPIHono();

// 注册路由定义
const registerRoute = createRoute({
  method: 'post',
  path: '/register',
  tags: ['认证'],
  summary: '用户注册',
  description: '创建新用户账户',
  request: {
    body: {
      content: {
        'application/json': {
          schema: RegisterInputSchema,
        },
      },
    },
  },
  responses: {
    201: {
      content: {
        'application/json': {
          schema: AuthResponseSchema,
        },
      },
      description: '注册成功',
    },
    400: {
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
      description: '邮箱已被注册',
    },
  },
});

// 登录路由定义
const loginRoute = createRoute({
  method: 'post',
  path: '/login',
  tags: ['认证'],
  summary: '用户登录',
  description: '使用邮箱和密码登录',
  request: {
    body: {
      content: {
        'application/json': {
          schema: LoginInputSchema,
        },
      },
    },
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: AuthResponseSchema,
        },
      },
      description: '登录成功',
    },
    401: {
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
      description: '邮箱或密码错误',
    },
  },
});

// 登出路由定义
const logoutRoute = createRoute({
  method: 'post',
  path: '/logout',
  tags: ['认证'],
  summary: '用户登出',
  description: '使当前 token 失效',
  security: [{ Bearer: [] }],
  responses: {
    200: {
      content: {
        'application/json': {
          schema: MessageSchema,
        },
      },
      description: '登出成功',
    },
    401: {
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
      description: '未认证',
    },
  },
});

// 获取当前用户路由定义
const meRoute = createRoute({
  method: 'get',
  path: '/me',
  tags: ['认证'],
  summary: '获取当前用户',
  description: '获取当前登录用户的信息',
  security: [{ Bearer: [] }],
  responses: {
    200: {
      content: {
        'application/json': {
          schema: UserResponseSchema,
        },
      },
      description: '成功',
    },
    401: {
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
      description: '未认证',
    },
    404: {
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
      description: '用户不存在',
    },
  },
});

// 注册
auth.openapi(registerRoute, async (c) => {
  const { email, password, name } = c.req.valid('json');

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    return c.json({ error: '该邮箱已被注册' }, 400);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
    },
  });

  const token = signToken({ userId: user.id, email: user.email });

  const safeUser: SafeUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  return c.json({
    message: '注册成功',
    user: {
      ...safeUser,
      createdAt: safeUser.createdAt.toISOString(),
      updatedAt: safeUser.updatedAt.toISOString(),
    },
    token,
  }, 201);
});

// 登录
auth.openapi(loginRoute, async (c) => {
  const { email, password } = c.req.valid('json');

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    return c.json({ error: '邮箱或密码错误' }, 401);
  }

  const isValidPassword = await bcrypt.compare(password, user.password);
  if (!isValidPassword) {
    return c.json({ error: '邮箱或密码错误' }, 401);
  }

  const token = signToken({ userId: user.id, email: user.email });

  const safeUser: SafeUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  return c.json({
    message: '登录成功',
    user: {
      ...safeUser,
      createdAt: safeUser.createdAt.toISOString(),
      updatedAt: safeUser.updatedAt.toISOString(),
    },
    token,
  });
});

// 登出
auth.use('/logout', authMiddleware);
auth.openapi(logoutRoute, async (c) => {
  const authHeader = c.req.header('Authorization');
  const token = authHeader!.slice(7);

  const expiresIn = getTokenExpirationSeconds(token);
  if (expiresIn > 0) {
    await tokenBlacklist.add(token, expiresIn);
  }

  return c.json({ message: '登出成功' });
});

// 获取当前用户
auth.use('/me', authMiddleware);
auth.openapi(meRoute, async (c) => {
  const { userId } = c.get('user');

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    return c.json({ error: '用户不存在' }, 404);
  }

  const safeUser: SafeUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  return c.json({
    user: {
      ...safeUser,
      createdAt: safeUser.createdAt.toISOString(),
      updatedAt: safeUser.updatedAt.toISOString(),
    },
  });
});

export default auth;

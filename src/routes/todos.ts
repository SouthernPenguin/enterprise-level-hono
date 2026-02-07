import { OpenAPIHono, createRoute } from '@hono/zod-openapi';

import { prisma } from '../lib/prisma.js';
import { cache } from '../lib/redis.js';
import { authMiddleware } from '../middleware/auth.js';
import {
  CreateTodoInputSchema,
  UpdateTodoInputSchema,
  TodoResponseSchema,
  TodoListResponseSchema,
  MessageSchema,
  ErrorSchema,
  IdParamSchema,
  TodoQuerySchema,
} from '../openapi/schemas.js';

const todos = new OpenAPIHono();

// 所有路由都需要认证
todos.use('*', authMiddleware);

// 获取所有 Todo 路由定义
const listTodosRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Todo'],
  summary: '获取 Todo 列表',
  description: '获取当前用户的所有 Todo，支持分页和筛选',
  security: [{ Bearer: [] }],
  request: {
    query: TodoQuerySchema,
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: TodoListResponseSchema,
        },
      },
      description: '成功',
    },
  },
});

// 获取单个 Todo 路由定义
const getTodoRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Todo'],
  summary: '获取单个 Todo',
  description: '根据 ID 获取 Todo 详情',
  security: [{ Bearer: [] }],
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: TodoResponseSchema,
        },
      },
      description: '成功',
    },
    404: {
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
      description: 'Todo 不存在',
    },
  },
});

// 创建 Todo 路由定义
const createTodoRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Todo'],
  summary: '创建 Todo',
  description: '创建新的 Todo 项',
  security: [{ Bearer: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: CreateTodoInputSchema,
        },
      },
    },
  },
  responses: {
    201: {
      content: {
        'application/json': {
          schema: TodoResponseSchema,
        },
      },
      description: '创建成功',
    },
  },
});

// 更新 Todo 路由定义
const updateTodoRoute = createRoute({
  method: 'patch',
  path: '/{id}',
  tags: ['Todo'],
  summary: '更新 Todo',
  description: '更新 Todo 的标题、描述或完成状态',
  security: [{ Bearer: [] }],
  request: {
    params: IdParamSchema,
    body: {
      content: {
        'application/json': {
          schema: UpdateTodoInputSchema,
        },
      },
    },
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: TodoResponseSchema,
        },
      },
      description: '更新成功',
    },
    404: {
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
      description: 'Todo 不存在',
    },
  },
});

// 删除 Todo 路由定义
const deleteTodoRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Todo'],
  summary: '删除 Todo',
  description: '删除指定的 Todo',
  security: [{ Bearer: [] }],
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: MessageSchema,
        },
      },
      description: '删除成功',
    },
    404: {
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
      description: 'Todo 不存在',
    },
  },
});

// 切换 Todo 完成状态路由定义
const toggleTodoRoute = createRoute({
  method: 'post',
  path: '/{id}/toggle',
  tags: ['Todo'],
  summary: '切换完成状态',
  description: '切换 Todo 的完成状态',
  security: [{ Bearer: [] }],
  request: {
    params: IdParamSchema,
  },
  responses: {
    200: {
      content: {
        'application/json': {
          schema: TodoResponseSchema,
        },
      },
      description: '状态已切换',
    },
    404: {
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
      description: 'Todo 不存在',
    },
  },
});

// Helper function to format todo for response
function formatTodo(todo: {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
}) {
  return {
    ...todo,
    createdAt: todo.createdAt.toISOString(),
    updatedAt: todo.updatedAt.toISOString(),
  };
}

// 获取所有 Todo
todos.openapi(listTodosRoute, async (c) => {
  const { userId } = c.get('user');
  const { completed, page = '1', limit = '10' } = c.req.valid('query');

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const cacheKey = `todos:${userId}:${completed ?? 'all'}:${pageNum}:${limitNum}`;
  const cached = await cache.get<{
    todos: ReturnType<typeof formatTodo>[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }>(cacheKey);
  if (cached) {
    return c.json(cached);
  }

  const where: { userId: string; completed?: boolean } = { userId };
  if (completed !== undefined) {
    where.completed = completed === 'true';
  }

  const [todosList, total] = await Promise.all([
    prisma.todo.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
    }),
    prisma.todo.count({ where }),
  ]);

  const result = {
    todos: todosList.map(formatTodo),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };

  await cache.set(cacheKey, result, 60);

  return c.json(result);
});

// 获取单个 Todo
todos.openapi(getTodoRoute, async (c) => {
  const { userId } = c.get('user');
  const { id } = c.req.valid('param');

  const todo = await prisma.todo.findFirst({
    where: { id, userId },
  });

  if (!todo) {
    return c.json({ error: 'Todo 不存在' }, 404);
  }

  return c.json({ todo: formatTodo(todo) });
});

// 创建 Todo
todos.openapi(createTodoRoute, async (c) => {
  const { userId } = c.get('user');
  const { title, description } = c.req.valid('json');

  const todo = await prisma.todo.create({
    data: {
      title,
      description,
      userId,
    },
  });

  await cache.delPattern(`todos:${userId}:*`);

  return c.json({ message: '创建成功', todo: formatTodo(todo) }, 201);
});

// 更新 Todo
todos.openapi(updateTodoRoute, async (c) => {
  const { userId } = c.get('user');
  const { id } = c.req.valid('param');
  const data = c.req.valid('json');

  const existingTodo = await prisma.todo.findFirst({
    where: { id, userId },
  });

  if (!existingTodo) {
    return c.json({ error: 'Todo 不存在' }, 404);
  }

  const todo = await prisma.todo.update({
    where: { id },
    data,
  });

  await cache.delPattern(`todos:${userId}:*`);

  return c.json({ message: '更新成功', todo: formatTodo(todo) });
});

// 删除 Todo
todos.openapi(deleteTodoRoute, async (c) => {
  const { userId } = c.get('user');
  const { id } = c.req.valid('param');

  const existingTodo = await prisma.todo.findFirst({
    where: { id, userId },
  });

  if (!existingTodo) {
    return c.json({ error: 'Todo 不存在' }, 404);
  }

  await prisma.todo.delete({
    where: { id },
  });

  await cache.delPattern(`todos:${userId}:*`);

  return c.json({ message: '删除成功' });
});

// 切换 Todo 完成状态
todos.openapi(toggleTodoRoute, async (c) => {
  const { userId } = c.get('user');
  const { id } = c.req.valid('param');

  const existingTodo = await prisma.todo.findFirst({
    where: { id, userId },
  });

  if (!existingTodo) {
    return c.json({ error: 'Todo 不存在' }, 404);
  }

  const todo = await prisma.todo.update({
    where: { id },
    data: { completed: !existingTodo.completed },
  });

  await cache.delPattern(`todos:${userId}:*`);

  return c.json({ message: '状态已切换', todo: formatTodo(todo) });
});

export default todos;

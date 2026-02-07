import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10);

  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      name: 'Demo User',
      password: hashedPassword,
      todos: {
        create: [
          {
            title: '学习 Hono.js',
            description: '了解 Hono.js 框架的基本用法',
            completed: true,
          },
          {
            title: '配置 Prisma',
            description: '设置 Prisma ORM 和数据库连接',
            completed: true,
          },
          {
            title: '实现 JWT 认证',
            description: '添加用户登录注册功能',
            completed: false,
          },
        ],
      },
    },
  });

  console.log('Seed completed:', user);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

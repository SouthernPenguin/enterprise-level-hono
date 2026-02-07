# Hono.js Backend

基于 Hono.js 的企业级后端 API 服务。

## 技术栈

- **框架**: Hono.js
- **数据库**: PostgreSQL + Prisma ORM
- **缓存**: Redis
- **认证**: JWT
- **运行时**: Node.js 20+
- **包管理**: pnpm

## 企业级特性

- TypeScript 严格模式
- ESLint + Prettier 代码规范
- Husky + lint-staged 提交钩子
- Commitlint 提交信息规范
- Vitest 单元测试和覆盖率
- Pino 结构化日志
- 环境变量验证
- 优雅关闭
- Docker 多阶段构建
- GitHub Actions CI/CD
- **OpenAPI/Swagger 文档**

## 快速开始

### 前置要求

- Node.js >= 20
- pnpm >= 9
- Docker (可选)

### 本地开发

```bash
# 安装依赖
pnpm install

# 启动数据库服务
docker-compose up -d db redis

# 配置环境变量
cp .env.example .env

# 数据库迁移
pnpm db:migrate

# 生成测试数据（可选）
pnpm db:seed

# 启动开发服务器
pnpm dev
```

### Docker 部署

```bash
# 构建并启动所有服务
docker-compose up -d

# 运行数据库迁移
docker-compose run --rm migrate

# 查看日志
docker-compose logs -f app
```

## 常用命令

### 开发

```bash
pnpm dev          # 启动开发服务器
pnpm build        # 构建生产版本
pnpm start        # 启动生产服务器
```

### 代码质量

```bash
pnpm lint         # ESLint 检查
pnpm lint:fix     # ESLint 自动修复
pnpm format       # Prettier 格式化
pnpm format:check # 检查格式
pnpm typecheck    # TypeScript 类型检查
```

### 测试

```bash
pnpm test           # 运行测试
pnpm test:watch     # 监听模式
pnpm test:coverage  # 测试覆盖率
pnpm test:e2e       # E2E 测试
```

### 数据库

```bash
pnpm db:generate     # 生成 Prisma 客户端
pnpm db:migrate      # 运行迁移（开发）
pnpm db:migrate:prod # 运行迁移（生产）
pnpm db:migrate:create # 创建迁移文件
pnpm db:push         # 推送 schema（开发）
pnpm db:seed         # 填充测试数据
pnpm db:studio       # 打开 Prisma Studio
pnpm db:reset        # 重置数据库
```

## API 接口

### API 文档

启动服务后访问以下地址查看交互式 API 文档：

| 地址 | 描述 |
|------|------|
| http://localhost:3000/docs | Swagger UI 文档 |
| http://localhost:3000/scalar | Scalar API Reference（更现代的 UI）|
| http://localhost:3000/openapi.json | OpenAPI 3.1 JSON Schema |

### 认证接口

| 方法 | 路径 | 描述 | 需要认证 |
|------|------|------|----------|
| POST | /api/auth/register | 用户注册 | 否 |
| POST | /api/auth/login | 用户登录 | 否 |
| POST | /api/auth/logout | 用户登出 | 是 |
| GET | /api/auth/me | 获取当前用户 | 是 |

### Todo 接口

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/todos | 获取所有 Todo |
| GET | /api/todos/:id | 获取单个 Todo |
| POST | /api/todos | 创建 Todo |
| PATCH | /api/todos/:id | 更新 Todo |
| DELETE | /api/todos/:id | 删除 Todo |
| POST | /api/todos/:id/toggle | 切换完成状态 |

### 健康检查

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | / | API 信息 |
| GET | /health | 健康检查（含数据库和 Redis 状态）|

## 项目结构

```
├── .github/
│   └── workflows/
│       └── ci.yml           # GitHub Actions CI
├── .husky/                   # Git hooks
├── prisma/
│   ├── schema.prisma        # 数据库模型
│   └── seed.ts              # 测试数据
├── src/
│   ├── config/
│   │   └── env.ts           # 环境变量验证
│   ├── lib/
│   │   ├── prisma.ts        # Prisma 客户端
│   │   ├── redis.ts         # Redis 客户端
│   │   ├── jwt.ts           # JWT 工具
│   │   └── logger.ts        # Pino 日志
│   ├── openapi/
│   │   └── schemas.ts       # OpenAPI Schema 定义
│   ├── middleware/
│   │   ├── auth.ts          # 认证中间件
│   │   └── error-handler.ts # 错误处理
│   ├── routes/
│   │   ├── auth.ts          # 认证路由
│   │   └── todos.ts         # Todo 路由
│   ├── test/
│   │   ├── setup.ts         # 测试配置
│   │   └── setup.e2e.ts     # E2E 测试配置
│   ├── types/
│   │   └── index.ts         # 类型定义
│   ├── utils/
│   │   ├── errors.ts        # 自定义错误类
│   │   └── index.ts         # 工具函数
│   └── index.ts             # 入口文件
├── .env.example
├── .eslintrc.mjs
├── .prettierrc
├── commitlint.config.mjs
├── docker-compose.yml
├── Dockerfile
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

## Git 提交规范

遵循 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

```
feat: 新功能
fix: 修复 bug
docs: 文档变更
style: 代码格式
refactor: 重构
perf: 性能优化
test: 测试相关
build: 构建系统
ci: CI 配置
chore: 其他变更
```

示例：
```bash
git commit -m "feat: add user authentication"
git commit -m "fix: resolve login error handling"
```

## 环境变量

| 变量 | 描述 | 必需 |
|------|------|------|
| NODE_ENV | 运行环境 | 否 |
| PORT | 服务端口 | 否 |
| DATABASE_URL | PostgreSQL 连接 URL | 是 |
| REDIS_URL | Redis 连接 URL | 否 |
| JWT_SECRET | JWT 密钥（至少 32 字符）| 是 |
| JWT_EXPIRES_IN | JWT 过期时间 | 否 |

## License

MIT

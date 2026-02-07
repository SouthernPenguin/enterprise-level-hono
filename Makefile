.PHONY: dev build start docker-up docker-down docker-build migrate seed clean

# 开发
dev:
	pnpm dev

# 构建
build:
	pnpm build

# 启动生产服务器
start:
	pnpm start

# 代码检查
lint:
	pnpm lint

lint-fix:
	pnpm lint:fix

# 格式化
format:
	pnpm format

format-check:
	pnpm format:check

# 类型检查
typecheck:
	pnpm typecheck

# 测试
test:
	pnpm test

test-watch:
	pnpm test:watch

test-coverage:
	pnpm test:coverage

test-e2e:
	pnpm test:e2e

# Docker 相关
docker-up:
	docker-compose up -d

docker-down:
	docker-compose down

docker-build:
	docker-compose build

docker-logs:
	docker-compose logs -f app

# 数据库迁移（本地开发）
migrate:
	pnpm db:migrate

# 生产环境迁移
migrate-prod:
	pnpm db:migrate:prod

# 创建迁移文件（不执行）
migrate-create:
	pnpm db:migrate:create

# 数据库推送（开发用，不创建迁移文件）
db-push:
	pnpm db:push

# 生成 Prisma 客户端
generate:
	pnpm db:generate

# 填充测试数据
seed:
	pnpm db:seed

# Prisma Studio
studio:
	pnpm db:studio

# 重置数据库
db-reset:
	pnpm db:reset

# 安装依赖
install:
	pnpm install

# 清理
clean:
	pnpm clean
	rm -rf node_modules

# 完整的本地开发设置
setup: install generate migrate seed
	@echo "Setup complete! Run 'make dev' to start the development server."

# Docker 完整部署
deploy: docker-build
	docker-compose up -d
	docker-compose run --rm migrate
	@echo "Deployment complete!"

# 质量检查（CI 用）
ci: lint typecheck test
	@echo "CI checks passed!"

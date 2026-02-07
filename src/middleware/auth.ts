import { Context, Next } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { verifyToken } from '../lib/jwt.js';
import { tokenBlacklist } from '../lib/redis.js';

export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new HTTPException(401, { message: '未提供认证令牌' });
  }

  const token = authHeader.slice(7);

  // 检查 token 是否在黑名单中
  const isBlacklisted = await tokenBlacklist.isBlacklisted(token);
  if (isBlacklisted) {
    throw new HTTPException(401, { message: '令牌已失效' });
  }

  try {
    const payload = verifyToken(token);
    c.set('user', payload);
    await next();
  } catch (error) {
    throw new HTTPException(401, { message: '无效的认证令牌' });
  }
}

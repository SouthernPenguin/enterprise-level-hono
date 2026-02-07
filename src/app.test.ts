import { describe, it, expect } from 'vitest';
import { Hono } from 'hono';

describe('Hono App', () => {
  const app = new Hono();

  app.get('/health', (c) => c.json({ status: 'ok' }));

  it('should respond to health check', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json).toEqual({ status: 'ok' });
  });

  it('should return 404 for unknown routes', async () => {
    app.notFound((c) => c.json({ error: 'Not found' }, 404));

    const res = await app.request('/unknown');
    expect(res.status).toBe(404);
  });
});

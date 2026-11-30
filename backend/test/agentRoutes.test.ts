import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import express from 'express';
import test from 'node:test';

test('development test-tool endpoint works without a Clerk session', async () => {
  process.env.NODE_ENV = 'development';
  process.env.CLERK_SECRET_KEY ??= 'sk_test_agent-route';
  process.env.CLERK_PUBLISHABLE_KEY ??= 'pk_test_agent-route';
  process.env.WEBHOOK_ENCRYPTION_KEY ??= Buffer.alloc(32, 1).toString('base64');
  process.env.GEMINI_API_KEY = '';

  const { default: agentRoutes } = await import('../src/routes/agent.routes');
  const app = express();
  app.use(express.json());
  app.use('/api/agent', agentRoutes);

  const server = createServer(app);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  try {
    const address = server.address();
    assert.ok(address && typeof address !== 'string');

    const response = await fetch(`http://127.0.0.1:${address.port}/api/agent/test-tool`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Connection: 'close',
      },
      body: JSON.stringify({ message: 'probe-123' }),
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      tool: 'test_echo',
      result: {
        ok: true,
        tool: 'test_echo',
        echoed: 'probe-123',
      },
    });

    const agentTestResponse = await fetch(`http://127.0.0.1:${address.port}/api/agent/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Connection: 'close',
      },
      body: JSON.stringify({ message: 'Appelle test_echo avec probe-123.' }),
    });

    assert.equal(agentTestResponse.status, 503);
    assert.deepEqual(await agentTestResponse.json(), {
      error: 'Agent not configured',
      message: 'Configurez GEMINI_API_KEY dans backend/.env puis redémarrez le backend.',
    });
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

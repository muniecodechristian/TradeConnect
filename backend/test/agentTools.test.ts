import assert from 'node:assert/strict';
import test from 'node:test';
import { testEchoTool } from '../src/services/agent.tools';

test('test_echo returns a bounded, side-effect-free result', async () => {
  const result = await testEchoTool.invoke({ message: 'probe-123' });

  assert.deepEqual(JSON.parse(result), {
    ok: true,
    tool: 'test_echo',
    echoed: 'probe-123',
  });
});

test('test_echo rejects empty and unexpected input', async () => {
  await assert.rejects(testEchoTool.invoke({ message: '' }));
  await assert.rejects(testEchoTool.invoke({ message: 'valid', extra: 'unexpected' }));
});

import { tool } from 'langchain';
import { z } from 'zod';

export const testEchoTool = tool(
  ({ message }) => JSON.stringify({
    ok: true,
    tool: 'test_echo',
    echoed: message,
  }),
  {
    name: 'test_echo',
    description: 'Echo a short message to verify that an agent tool is working. This tool has no side effects.',
    schema: z.object({
      message: z.string().trim().min(1).max(300),
    }).strict(),
  },
);

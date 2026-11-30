import { ChatGoogle } from '@langchain/google/node';
import { createAgent } from 'langchain';
import { env } from '../config/env';
import { testEchoTool } from './agent.tools';

const systemPrompt = `You are TradeConnect's development assistant.
Answer in French. Use the test_echo tool when the user asks to test or echo a message.
Never claim a tool was executed unless it appears in the tool results.
The test tool only echoes user-provided text and has no side effects.`;

function createConfiguredAgent() {
  if (!env.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is required to run the agent.');
  }

  const model = new ChatGoogle({
    apiKey: env.geminiApiKey,
    model: 'gemini-2.5-flash',
    temperature: 0,
    maxOutputTokens: 500,
    maxRetries: 1,
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
    ],
  });

  return createAgent({
    model,
    tools: [testEchoTool],
    systemPrompt,
  });
}

type ConfiguredAgent = ReturnType<typeof createConfiguredAgent>;

export class AgentService {
  private agent?: ConfiguredAgent;

  public get isConfigured(): boolean {
    return Boolean(env.geminiApiKey);
  }

  public async invoke(message: string): Promise<{
    answer: string | Array<unknown>;
    toolExecutions: number;
  }> {
    const result = await this.getAgent().invoke({
      messages: [{ role: 'user', content: message }],
    });
    const finalMessage = result.messages.at(-1);

    if (!finalMessage) {
      throw new Error('The agent returned no messages.');
    }

    return {
      answer: finalMessage.content,
      toolExecutions: result.messages.filter((item) => item.getType() === 'tool').length,
    };
  }

  public async runTestTool(message: string): Promise<string> {
    return testEchoTool.invoke({ message });
  }

  private getAgent(): ConfiguredAgent {
    if (!this.agent) {
      this.agent = createConfiguredAgent();
    }

    return this.agent;
  }
}

export const agentService = new AgentService();

import { agentService } from '../services/agent.service';

async function runAgentDemo() {
  if (!agentService.isConfigured) {
    throw new Error('GEMINI_API_KEY is required. Add it to backend/.env before running this demo.');
  }

  const probe = `agent-demo-${Date.now()}`;
  const result = await agentService.invoke(
    `Utilise test_echo pour répéter exactement ce message : ${probe}`,
  );

  if (result.toolExecutions < 1) {
    throw new Error('The agent responded without executing test_echo.');
  }

  console.log('Agent and tool check passed.');
  console.log(JSON.stringify({
    toolExecutions: result.toolExecutions,
    answer: result.answer,
  }, null, 2));
}

runAgentDemo().catch((error: unknown) => {
  console.error('Agent demo failed:', error);
  process.exitCode = 1;
});

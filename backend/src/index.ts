import app from './app';
import { connectToDatabase } from './config/database';
import { env, hasClerkConfiguration } from './config/env';

async function startServer(): Promise<void> {
  if (hasClerkConfiguration) {
    await connectToDatabase();
  }

  app.listen(env.port, () => {
    console.info(`TradeConnect API listening on port ${env.port}`);
  });
}

startServer().catch((error: unknown) => {
  console.error('Failed to start the TradeConnect API:', error);
  process.exitCode = 1;
});

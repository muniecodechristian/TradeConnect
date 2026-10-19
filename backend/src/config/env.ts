import dotenv from 'dotenv';

dotenv.config();

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 5000),
  mongoUri: requiredEnv('MONGO_URI'),
  jwtSecret: requiredEnv('JWT_SECRET'),
  metaApiToken: process.env.METAAPI_TOKEN,
  geminiApiKey: process.env.GEMINI_API_KEY,
  investorPasswordEncryptionKey: process.env.INVESTOR_PASSWORD_ENCRYPTION_KEY,
};

if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

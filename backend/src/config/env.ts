import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 5000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tradeconnect',
  jwtSecret: process.env.JWT_SECRET || 'tradeconnect-jwt-secret-dev-2026-xyz',
  geminiApiKey: process.env.GEMINI_API_KEY,
  fredApiKey: process.env.FRED_API_KEY,
  finnhubApiKey: process.env.FINNHUB_API_KEY,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  metaApiToken: process.env.METAAPI_TOKEN,
  investorPasswordEncryptionKey: process.env.INVESTOR_PASSWORD_ENCRYPTION_KEY,
};

if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

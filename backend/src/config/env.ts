import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 5000),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tradeconnect',
  betterAuthSecret: process.env.BETTER_AUTH_SECRET?.trim() || '',
  betterAuthUrl: process.env.BETTER_AUTH_URL?.trim() || `http://localhost:${Number(process.env.PORT ?? 5000)}`,
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim() || '',
  redisEnabled: false,
  redisUrl: '',
  rabbitMqUrl: process.env.RABBITMQ_URL || 'amqp://127.0.0.1:5672',
  clerkSecretKey: process.env.CLERK_SECRET_KEY,
  clerkPublishableKey: process.env.CLERK_PUBLISHABLE_KEY,
  clerkAuthorizedParties: (process.env.CLERK_AUTHORIZED_PARTIES ?? '')
    .split(',')
    .map((party) => party.trim())
    .filter(Boolean),
  webhookEncryptionKey: process.env.WEBHOOK_ENCRYPTION_KEY ?? '',
  geminiApiKey: process.env.GEMINI_API_KEY,
  fredApiKey: process.env.FRED_API_KEY,
  finnhubApiKey: process.env.FINNHUB_API_KEY,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  metaApiToken: process.env.METAAPI_TOKEN,
  investorPasswordEncryptionKey: process.env.INVESTOR_PASSWORD_ENCRYPTION_KEY,
};

export const hasGoogleOAuthConfiguration = Boolean(env.googleClientId && env.googleClientSecret);
export const guestAssistantPreviewEnabled = process.env.ENABLE_GUEST_ASSISTANT_PREVIEW === undefined
  ? process.env.NODE_ENV !== 'production'
  : process.env.ENABLE_GUEST_ASSISTANT_PREVIEW === 'true';

if (!Number.isInteger(env.port) || env.port < 1 || env.port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

if (guestAssistantPreviewEnabled && process.env.NODE_ENV === 'production') {
  throw new Error('ENABLE_GUEST_ASSISTANT_PREVIEW cannot be enabled in production.');
}
if (env.clerkAuthorizedParties.includes('*')) {
  throw new Error('CLERK_AUTHORIZED_PARTIES must contain explicit trusted origins, not a wildcard.');
}

const webhookEncryptionKeyBytes = Buffer.from(env.webhookEncryptionKey, 'base64');
if (
  webhookEncryptionKeyBytes.length !== 32
  || webhookEncryptionKeyBytes.toString('base64') !== env.webhookEncryptionKey
) {
  throw new Error('WEBHOOK_ENCRYPTION_KEY must be a base64-encoded 32-byte key.');
}

const frontendOrigin = new URL(env.frontendUrl);
if (frontendOrigin.pathname !== '/' || frontendOrigin.search || frontendOrigin.hash) {
  throw new Error('FRONTEND_URL must be an origin without a path, query, or fragment.');
}
if (process.env.NODE_ENV === 'production' && frontendOrigin.protocol !== 'https:') {
  throw new Error('FRONTEND_URL must use HTTPS in production.');
}

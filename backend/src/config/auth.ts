import crypto from 'node:crypto';
import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from 'node:http';
import mongoose from 'mongoose';
import { env, hasGoogleOAuthConfiguration } from './env';
import { logger } from '../middlewares/logger';

// Keep native dynamic import() intact under CommonJS tsc output so Node 22 loads ESM-only better-auth cleanly.
const importEsm = new Function('specifier', 'return import(specifier)') as <T = any>(
  specifier: string,
) => Promise<T>;

export interface BetterAuthUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  emailVerified?: boolean;
  role?: string;
  preferredLanguage?: string;
  onboardingCompleted?: boolean;
}

export interface BetterAuthSessionResult {
  user: BetterAuthUser;
  session: {
    id: string;
    userId: string;
    expiresAt: string | Date;
    token?: string;
  };
}

interface BetterAuthBundle {
  auth: {
    api: {
      getSession: (args: { headers: Headers }) => Promise<BetterAuthSessionResult | null>;
    };
  };
  handler: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
  fromNodeHeaders: (headers: IncomingHttpHeaders) => Headers;
}

let bundlePromise: Promise<BetterAuthBundle> | null = null;

function resolveAuthSecret(): string {
  if (env.betterAuthSecret && env.betterAuthSecret.length >= 16) {
    return env.betterAuthSecret;
  }
  logger.warn(
    '[BETTER_AUTH] BETTER_AUTH_SECRET is not set. Deriving a temporary secret from WEBHOOK_ENCRYPTION_KEY. Configure BETTER_AUTH_SECRET in production.',
  );
  return crypto
    .createHmac('sha256', Buffer.from(env.webhookEncryptionKey, 'base64'))
    .update('tradeconnect-better-auth-v1')
    .digest('hex');
}

async function initBetterAuth(): Promise<BetterAuthBundle> {
  if (!mongoose.connection.readyState) {
    await mongoose.connect(env.mongoUri);
  }

  const [{ betterAuth }, { mongodbAdapter }, { toNodeHandler, fromNodeHeaders }] =
    await Promise.all([
      importEsm('better-auth'),
      importEsm('better-auth/adapters/mongodb'),
      importEsm('better-auth/node'),
    ]);

  const db = mongoose.connection.getClient().db();
  const isProduction = process.env.NODE_ENV === 'production';

  const socialProviders: Record<string, { clientId: string; clientSecret: string }> = {};
  if (hasGoogleOAuthConfiguration) {
    socialProviders.google = {
      clientId: env.googleClientId,
      clientSecret: env.googleClientSecret,
    };
  }

  const trustedOrigins = new Set<string>([env.frontendUrl, env.betterAuthUrl]);
  for (const origin of env.clerkAuthorizedParties) {
    trustedOrigins.add(origin);
  }

  const auth = betterAuth({
    database: mongodbAdapter(db),
    secret: resolveAuthSecret(),
    baseURL: env.betterAuthUrl,
    trustedOrigins: [...trustedOrigins],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
    },
    ...(Object.keys(socialProviders).length > 0 ? { socialProviders } : {}),
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // slide expiration every 24h
      cookieCache: {
        enabled: true,
        maxAge: 60 * 5, // 5 min encrypted cache
        strategy: 'jwe',
      },
    },
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ['google'],
        allowDifferentEmails: false,
      },
    },
    user: {
      additionalFields: {
        role: {
          type: 'string',
          required: false,
          defaultValue: 'user',
          input: false,
        },
        preferredLanguage: {
          type: 'string',
          required: false,
          defaultValue: 'fr',
        },
        onboardingCompleted: {
          type: 'boolean',
          required: false,
          defaultValue: false,
        },
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      storage: 'database',
      customRules: {
        '/sign-in/email': { window: 60, max: 5 },
        '/sign-up/email': { window: 60, max: 3 },
        '/forget-password': { window: 60, max: 3 },
      },
    },
    advanced: {
      useSecureCookies: isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax',
      },
    },
  });

  return {
    auth,
    handler: toNodeHandler(auth),
    fromNodeHeaders,
  };
}

export function getBetterAuthBundle(): Promise<BetterAuthBundle> {
  if (!bundlePromise) {
    bundlePromise = initBetterAuth().catch((error) => {
      bundlePromise = null;
      throw error;
    });
  }
  return bundlePromise;
}

export async function getBetterAuthSession(
  headers: IncomingHttpHeaders,
): Promise<BetterAuthSessionResult | null> {
  const { auth, fromNodeHeaders } = await getBetterAuthBundle();
  return auth.api.getSession({
    headers: fromNodeHeaders(headers),
  });
}

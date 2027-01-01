import { NextFunction, Request, Response } from 'express';
import {
  getBetterAuthSession,
  type BetterAuthSessionResult,
  type BetterAuthUser,
} from '../config/auth';
import { userRepository } from '../config/dependencies';
import { UserAccount } from '../models/UserAccount';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
  userRole?: 'user' | 'admin';
  user?: BetterAuthUser;
  session?: BetterAuthSessionResult['session'];
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === 11000
  );
}

async function resolveOrCreateBusinessUser(
  authUser: BetterAuthUser,
): Promise<UserAccount | null> {
  const normalizedEmail = authUser.email.trim().toLowerCase();
  const displayName = (authUser.name?.trim() || normalizedEmail.split('@')[0] || 'Trader').slice(
    0,
    120,
  );

  // 1. Direct lookup via MongoUserRepository by Better Auth ID
  const byBetterAuthId = await userRepository.findByBetterAuthId(authUser.id);
  if (byBetterAuthId) return byBetterAuthId;

  // 2. Link existing MongoDB business user by email (preserves Trades / Portfolios / Backtests)
  const byEmail = await userRepository.findByEmail(normalizedEmail);
  if (byEmail?.id) {
    if (byEmail.betterAuthId && byEmail.betterAuthId !== authUser.id) {
      return null;
    }
    if (!authUser.emailVerified && byEmail.clerkId) {
      return null;
    }
    const linked = await userRepository.linkBetterAuthId(
      byEmail.id,
      authUser.id,
      byEmail.displayName || displayName,
    );
    return linked ?? userRepository.findByBetterAuthId(authUser.id);
  }

  // 3. Provision a fresh business User document via repository
  try {
    return await userRepository.save(
      new UserAccount({
        betterAuthId: authUser.id,
        email: normalizedEmail,
        displayName,
        role: 'user',
        credits: 3,
        plan: 'free',
        onboardingCompleted: Boolean(authUser.onboardingCompleted),
      }),
    );
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    return userRepository.findByBetterAuthId(authUser.id);
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sessionResult = await getBetterAuthSession(req.headers);
    if (!sessionResult?.session || !sessionResult.user?.id || !sessionResult.user.email) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Une session authentifiée valide est requise.',
      });
      return;
    }

    const businessUser = await resolveOrCreateBusinessUser(sessionResult.user);
    if (!businessUser?.id) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'Ce compte ne peut pas être associé au profil métier existant.',
      });
      return;
    }

    req.user = sessionResult.user;
    req.session = sessionResult.session;
    req.userId = businessUser.id;
    req.userEmail = businessUser.email;
    req.userRole = businessUser.role ?? 'user';
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...allowedRoles: Array<'user' | 'admin'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.userId || !req.userRole) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentification requise.',
      });
      return;
    }

    if (!allowedRoles.includes(req.userRole)) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'Vous n’avez pas les permissions nécessaires.',
      });
      return;
    }

    next();
  };
}

// Compatibility aliases so existing route modules stay intact
export const authMiddleware = requireAuth;
export const syncClerkProfileMiddleware = requireAuth;

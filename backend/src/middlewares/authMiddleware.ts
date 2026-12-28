import { clerkClient, getAuth } from '@clerk/express';
import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { userRepository } from '../config/dependencies';
import { UserAccount } from '../models/UserAccount';
import { SESSION_COOKIE_NAME, parseCookieValue, verifySessionJwt } from '../utils/localAuthCrypto';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
  clerkUserId?: string;
}

interface VerifiedClerkProfile {
  clerkId: string;
  email: string;
  displayName: string;
}

interface AuthMiddlewareOptions {
  syncProfile?: boolean;
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === 11000;
}

async function getVerifiedClerkProfile(clerkUserId: string): Promise<VerifiedClerkProfile | null> {
  const clerkUser = await clerkClient.users.getUser(clerkUserId);
  const primaryEmail = clerkUser.emailAddresses.find(
    (address) => address.id === clerkUser.primaryEmailAddressId,
  );

  if (!primaryEmail || primaryEmail.verification?.status !== 'verified') {
    return null;
  }

  const email = primaryEmail.emailAddress.trim().toLowerCase();
  const displayName = [
    clerkUser.fullName,
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' '),
    clerkUser.username,
    email.split('@')[0],
  ]
    .map((name) => name?.replace(/[\u0000-\u001f\u007f]/g, '').trim())
    .find((name) => Boolean(name))
    ?.slice(0, 120) || 'Trader';

  return { clerkId: clerkUserId, email, displayName };
}

async function getOrCreateLocalUser(
  clerkUserId: string,
  verifiedProfile?: VerifiedClerkProfile,
): Promise<UserAccount | null> {
  const linkedUser = await userRepository.findByClerkId(clerkUserId);
  if (linkedUser) return linkedUser;

  const profile = verifiedProfile ?? await getVerifiedClerkProfile(clerkUserId);
  if (!profile) return null;

  const existingUser = await userRepository.findByEmail(profile.email);
  if (existingUser) {
    if (existingUser.clerkId && existingUser.clerkId !== clerkUserId) {
      return null;
    }

    if (existingUser.id && existingUser.clerkId !== clerkUserId) {
      const linked = await userRepository.linkClerkId(existingUser.id, clerkUserId, profile.displayName);
      if (linked) return linked;
    }

    return userRepository.findByClerkId(clerkUserId);
  }

  try {
    return await userRepository.save(new UserAccount({
      clerkId: clerkUserId,
      email: profile.email,
      displayName: profile.displayName,
      credits: 3,
      plan: 'free',
      onboardingCompleted: false,
    }));
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const userCreatedByConcurrentRequest = await userRepository.findByClerkId(clerkUserId);
    if (userCreatedByConcurrentRequest) return userCreatedByConcurrentRequest;
    const userWithConflictingEmail = await userRepository.findByEmail(profile.email);
    if (userWithConflictingEmail) return null;
    throw error;
  }
}

export function createAuthMiddleware(options: AuthMiddlewareOptions = {}) {
  return async function verifySession(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      if (env.authProvider === 'local') {
        const token = parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
        const payload = token ? verifySessionJwt(token) : null;
        if (!payload) {
          res.status(401).json({
            error: 'Unauthorized',
            message: 'Session invalide ou expirée.',
          });
          return;
        }
        const localUser = await userRepository.findById(payload.sub);
        if (!localUser?.id) {
          res.status(401).json({
            error: 'Unauthorized',
            message: 'Utilisateur introuvable.',
          });
          return;
        }
        req.userId = localUser.id;
        req.userEmail = localUser.email;
        next();
        return;
      }

      const { userId: clerkUserId } = getAuth(req);
      if (!clerkUserId) {
        res.status(401).json({
          error: 'Unauthorized',
          message: 'A valid Clerk session token is required.',
        });
        return;
      }

      const verifiedProfile: VerifiedClerkProfile | undefined = options.syncProfile
        ? (await getVerifiedClerkProfile(clerkUserId)) ?? undefined
        : undefined;
      if (options.syncProfile && !verifiedProfile) {
        res.status(403).json({
          error: 'Account linking required',
          message: 'Verify your primary email address or contact support to link this account.',
        });
        return;
      }

      let user = await getOrCreateLocalUser(clerkUserId, verifiedProfile);
      if (!user?.id) {
        res.status(403).json({
          error: 'Account linking required',
          message: 'Verify your primary email address or contact support to link this account.',
        });
        return;
      }

      if (verifiedProfile) {
        try {
          const synchronizedUser = await userRepository.syncClerkProfile(
            user.id,
            clerkUserId,
            verifiedProfile.email,
            verifiedProfile.displayName,
          );
          if (!synchronizedUser) {
            res.status(403).json({
              error: 'Account linking required',
              message: 'This Clerk account is not linked to the local user.',
            });
            return;
          }
          user = synchronizedUser;
        } catch (error) {
          if (isDuplicateKeyError(error)) {
            res.status(409).json({
              error: 'Account conflict',
              message: 'The verified email is already associated with another account.',
            });
            return;
          }
          throw error;
        }
      }

      req.userId = user.id;
      req.userEmail = user.email;
      req.clerkUserId = clerkUserId;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const authMiddleware = createAuthMiddleware();
export const syncClerkProfileMiddleware = createAuthMiddleware({ syncProfile: true });

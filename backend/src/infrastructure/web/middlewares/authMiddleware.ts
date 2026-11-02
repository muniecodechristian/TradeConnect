import { clerkClient, getAuth } from '@clerk/express';
import { NextFunction, Request, Response } from 'express';
import { userRepository } from '../../../config/container';
import { UserAggregate } from '../../../domain/aggregates/UserAggregate';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
  clerkUserId?: string;
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === 11000;
}

async function getOrCreateLocalUser(clerkUserId: string): Promise<UserAggregate | null> {
  const linkedUser = await userRepository.findByClerkId(clerkUserId);
  if (linkedUser) return linkedUser;

  const clerkUser = await clerkClient.users.getUser(clerkUserId);
  const primaryEmail = clerkUser.emailAddresses.find(
    (address) => address.id === clerkUser.primaryEmailAddressId,
  );

  if (!primaryEmail || primaryEmail.verification?.status !== 'verified') {
    return null;
  }

  const displayName = [clerkUser.firstName, clerkUser.lastName]
    .filter(Boolean)
    .join(' ')
    .trim() || clerkUser.username || primaryEmail.emailAddress.split('@')[0];

  const existingUser = await userRepository.findByEmail(primaryEmail.emailAddress);
  if (existingUser) {
    if (existingUser.clerkId && existingUser.clerkId !== clerkUserId) {
      return null;
    }

    if (existingUser.id && existingUser.clerkId !== clerkUserId) {
      const linked = await userRepository.linkClerkId(existingUser.id, clerkUserId, displayName);
      if (linked) return linked;
    }

    return userRepository.findByClerkId(clerkUserId);
  }

  try {
    return await userRepository.save(new UserAggregate({
      clerkId: clerkUserId,
      email: primaryEmail.emailAddress,
      displayName,
      credits: 3,
      plan: 'free',
      onboardingCompleted: false,
    }));
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    const userCreatedByConcurrentRequest = await userRepository.findByClerkId(clerkUserId);
    if (userCreatedByConcurrentRequest) return userCreatedByConcurrentRequest;
    throw error;
  }
}

export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { userId: clerkUserId } = getAuth(req);
    if (!clerkUserId) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'A valid Clerk session token is required.',
      });
      return;
    }

    const user = await getOrCreateLocalUser(clerkUserId);
    if (!user?.id) {
      res.status(403).json({
        error: 'Account linking required',
        message: 'Verify your primary email address or contact support to link this account.',
      });
      return;
    }

    req.userId = user.id;
    req.userEmail = user.email;
    req.clerkUserId = clerkUserId;
    next();
  } catch (error) {
    next(error);
  }
}


import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { portfolioService, userRepository } from '../config/dependencies';
import { UserModel } from '../models/User';
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  hashPassword,
  signSessionJwt,
  verifyPassword,
} from '../utils/localAuthCrypto';

const registerSchema = z.strictObject({
  username: z.string().trim().min(2, 'Le nom d’utilisateur doit contenir au moins 2 caractères.').max(60),
  email: z.string().trim().email('Adresse email invalide.').max(254).transform((v) => v.toLowerCase()),
  password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères.').max(128),
});

const loginSchema = z.strictObject({
  email: z.string().trim().email('Adresse email invalide.').max(254).transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Mot de passe requis.').max(128),
});

export class LocalAuthController {
  public async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { username, email, password } = registerSchema.parse(req.body);

      const existing = await UserModel.findOne({ email }).select('_id').lean().exec();
      if (existing) {
        res.status(409).json({
          error: 'Conflict',
          message: 'Un compte existe déjà avec cette adresse email.',
        });
        return;
      }

      const created = await UserModel.create({
        email,
        displayName: username,
        passwordHash: hashPassword(password),
        credits: 3,
        plan: 'free',
        onboardingCompleted: false,
      });

      const userId = created._id.toString();
      await portfolioService.ensureDefaultDemoPortfolio(userId);

      const token = signSessionJwt(userId, created.email);
      res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());

      res.status(201).json({
        user: {
          id: userId,
          email: created.email,
          displayName: created.displayName,
          credits: created.credits,
          plan: created.plan,
          onboardingCompleted: created.onboardingCompleted,
          hasWebhookSecret: await userRepository.hasWebhookSecret(userId),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = loginSchema.parse(req.body);

      const user = await UserModel.findOne({ email }).select('+passwordHash').exec();
      if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
        res.status(401).json({
          error: 'Unauthorized',
          message: 'Email ou mot de passe incorrect.',
        });
        return;
      }

      const userId = user._id.toString();
      await portfolioService.ensureDefaultDemoPortfolio(userId);

      const token = signSessionJwt(userId, user.email);
      res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());

      res.status(200).json({
        user: {
          id: userId,
          email: user.email,
          displayName: user.displayName,
          credits: user.credits,
          plan: user.plan,
          onboardingCompleted: user.onboardingCompleted,
          hasWebhookSecret: await userRepository.hasWebhookSecret(userId),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public logout(_req: Request, res: Response): void {
    const opts = getSessionCookieOptions();
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: opts.httpOnly,
      secure: opts.secure,
      sameSite: opts.sameSite,
      path: opts.path,
    });
    res.status(200).json({ ok: true });
  }
}

export const localAuthController = new LocalAuthController();

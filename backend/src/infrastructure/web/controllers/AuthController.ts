import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { userRepository } from '../../../config/container';
import { UserAggregate } from '../../../domain/aggregates/UserAggregate';
import { env } from '../../../config/env';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  displayName: z.string().min(2, 'Display name must be at least 2 characters long'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export class AuthController {
  public async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = registerSchema.parse(req.body);

      const existing = await userRepository.findByEmail(validated.email);
      if (existing) {
        res.status(409).json({ error: 'Conflict', message: 'An account with this email already exists.' });
        return;
      }

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(validated.password, salt);

      const newUser = new UserAggregate({
        email: validated.email,
        displayName: validated.displayName,
        passwordHash,
        credits: 3, // 3 free credits on signup (freemium model)
        plan: 'free',
        onboardingCompleted: false,
      });

      const savedUser = await userRepository.save(newUser);

      const token = jwt.sign(
        { userId: savedUser.id, email: savedUser.email },
        env.jwtSecret,
        { expiresIn: '7d' },
      );

      res.status(201).json({
        token,
        user: {
          id: savedUser.id,
          email: savedUser.email,
          displayName: savedUser.displayName,
          credits: savedUser.credits,
          plan: savedUser.plan,
          onboardingCompleted: savedUser.onboardingCompleted,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  public async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = loginSchema.parse(req.body);

      const user = await userRepository.findByEmail(validated.email);
      if (!user) {
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid email or password.' });
        return;
      }

      const isMatch = await bcrypt.compare(validated.password, user.passwordHash);
      if (!isMatch) {
        res.status(401).json({ error: 'Unauthorized', message: 'Invalid email or password.' });
        return;
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email },
        env.jwtSecret,
        { expiresIn: '7d' },
      );

      res.status(200).json({
        token,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          credits: user.credits,
          plan: user.plan,
          onboardingCompleted: user.onboardingCompleted,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  public async me(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Unauthorized', message: 'User not authenticated' });
        return;
      }

      const user = await userRepository.findById(req.userId);
      if (!user) {
        res.status(404).json({ error: 'Not Found', message: 'User not found' });
        return;
      }

      res.status(200).json({
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          credits: user.credits,
          plan: user.plan,
          onboardingCompleted: user.onboardingCompleted,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  public async rechargeCredits(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
      }
      const amount = Number(req.body.amount) || 10;
      const updated = await userRepository.addCredits(req.userId, amount);
      res.status(200).json({
        message: `${amount} credits added successfully.`,
        credits: updated.credits,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();

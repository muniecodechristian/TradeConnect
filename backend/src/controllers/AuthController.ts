import { NextFunction, Response } from 'express';
import { portfolioService, userRepository } from '../config/dependencies';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { encryptWebhookSecret, generateWebhookSecret } from '../utils/webhookCrypto';

export class AuthController {
  public async me(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Unauthorized', message: 'User not authenticated.' });
        return;
      }

      const user = await userRepository.findById(req.userId);
      if (!user) {
        res.status(404).json({ error: 'Not Found', message: 'User not found.' });
        return;
      }

      await portfolioService.ensureDefaultDemoPortfolio(req.userId);

      res.status(200).json({
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          credits: user.credits,
          plan: user.plan,
          onboardingCompleted: user.onboardingCompleted,
          hasWebhookSecret: await userRepository.hasWebhookSecret(req.userId),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  public async rotateWebhookSecret(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Unauthorized', message: 'User not authenticated.' });
        return;
      }

      const webhookSecret = generateWebhookSecret();
      const saved = await userRepository.saveWebhookSecret(
        req.userId,
        encryptWebhookSecret(webhookSecret),
      );
      if (!saved) {
        res.status(404).json({ error: 'Not Found', message: 'User not found.' });
        return;
      }

      res.status(201).json({
        webhookSecret,
        message: 'Copy this secret now. It cannot be retrieved again.',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();

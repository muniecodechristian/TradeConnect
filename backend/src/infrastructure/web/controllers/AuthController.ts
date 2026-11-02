import { NextFunction, Response } from 'express';
import { userRepository } from '../../../config/container';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';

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
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();

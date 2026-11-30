import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { AgentService } from '../services/agent.service';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';

const messageSchema = z.object({
  message: z.string().trim().min(1).max(3000),
}).strict();

const testToolMessageSchema = z.object({
  message: z.string().trim().min(1).max(300),
}).strict();

export class AgentController {
  constructor(private readonly service: AgentService) {}

  public async chat(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const parsed = messageSchema.safeParse(req.body);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    if (!this.service.isConfigured) {
      res.status(503).json({
        error: 'Agent not configured',
        message: 'Configurez GEMINI_API_KEY dans backend/.env.',
      });
      return;
    }

    try {
      res.status(200).json(await this.service.invoke(parsed.data.message));
    } catch (error) {
      next(error);
    }
  }

  public async testTool(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const parsed = testToolMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    try {
      const result = await this.service.runTestTool(parsed.data.message);
      res.status(200).json({
        tool: 'test_echo',
        result: JSON.parse(result),
      });
    } catch (error) {
      next(error);
    }
  }

  public async test(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const parsed = testToolMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }

    if (!this.service.isConfigured) {
      res.status(503).json({
        error: 'Agent not configured',
        message: 'Configurez GEMINI_API_KEY dans backend/.env puis redémarrez le backend.',
      });
      return;
    }

    try {
      res.status(200).json(await this.service.invoke(parsed.data.message));
    } catch (error) {
      next(error);
    }
  }
}

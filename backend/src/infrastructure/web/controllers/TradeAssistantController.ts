import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { TradeAssistantService } from '../../../application/services/TradeAssistantService';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { logger } from '../middlewares/logger';

const chatRequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.string().trim().min(1).max(5000),
  }).strict()).min(1).max(10)
    .refine((messages) => messages[messages.length - 1]?.role === 'user', {
      message: 'The last message must be from the user.',
    }),
}).strict();

const guestChatRequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.string().trim().min(1).max(2000),
  }).strict()).min(1).max(6)
    .refine((messages) => messages[messages.length - 1]?.role === 'user', {
      message: 'The last message must be from the user.',
    })
    .refine((messages) => messages.reduce((total, message) => total + message.content.length, 0) <= 12000, {
      message: 'Guest assistant history is too large.',
    }),
}).strict();

type AssistantEmitter = (name: 'delta' | 'status', data: Record<string, unknown>) => void;

export class TradeAssistantController {
  constructor(private readonly assistant: TradeAssistantService) {}

  public async stream(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const parsedRequest = chatRequestSchema.safeParse(req.body);
    if (!parsedRequest.success) {
      next(parsedRequest.error);
      return;
    }

    if (!this.assistant.isConfigured) {
      res.status(503).json({
        error: 'Assistant not configured',
        message: 'L’assistant n’est pas configuré côté serveur. Ajoutez GEMINI_API_KEY au backend.',
      });
      return;
    }

    await this.writeStream(res, (signal, emit) => (
      this.assistant.stream(req.userId!, parsedRequest.data.messages, emit, signal)
    ));
  }

  public async streamGuest(req: Request, res: Response, next: NextFunction): Promise<void> {
    const parsedRequest = guestChatRequestSchema.safeParse(req.body);
    if (!parsedRequest.success) {
      next(parsedRequest.error);
      return;
    }

    if (!this.assistant.isConfigured) {
      res.status(503).json({
        error: 'Assistant not configured',
        message: 'Désolé, l’assistant IA est temporairement indisponible. Réessayez un peu plus tard.',
      });
      return;
    }

    await this.writeStream(res, (signal, emit) => (
      this.assistant.streamGuest(parsedRequest.data.messages, emit, signal)
    ));
  }

  private async writeStream(
    res: Response,
    action: (signal: AbortSignal, emit: AssistantEmitter) => Promise<void>,
  ): Promise<void> {
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const abortController = new AbortController();
    res.on('close', () => abortController.abort());

    const send = (event: string, data: Record<string, unknown>) => {
      if (!res.writableEnded && !res.destroyed) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };

    try {
      await action(abortController.signal, (name, data) => send(name, data));
      if (!abortController.signal.aborted) send('done', {});
    } catch (error) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      logger.error(`Trade assistant stream failed (${errorName}).`);
      if (!abortController.signal.aborted) {
        send('error', { message: 'L’assistant n’a pas pu répondre. Réessayez dans un instant.' });
      }
    } finally {
      if (!res.writableEnded) res.end();
    }
  }
}

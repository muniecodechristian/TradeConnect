import { Request, Response, NextFunction } from 'express';
import { InsufficientCreditsError } from '../../../domain/exceptions/InsufficientCreditsError';
import { TradeNotFoundError } from '../../../domain/exceptions/TradeNotFoundError';
import { ZodError } from 'zod';
import { logger } from './logger';

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction,
): void {
  logger.error(`Error during ${req.method} ${req.url}: ${err.message || err}`);

  if (err instanceof InsufficientCreditsError) {
    res.status(403).json({
      error: 'Forbidden',
      code: 'INSUFFICIENT_CREDITS',
      message: err.message,
    });
    return;
  }

  if (err instanceof TradeNotFoundError) {
    res.status(404).json({
      error: 'Not Found',
      code: 'TRADE_NOT_FOUND',
      message: err.message,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Bad Request',
      code: 'VALIDATION_ERROR',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  const statusCode = err.status || err.statusCode || 500;
  res.status(statusCode).json({
    error: err.name || 'InternalServerError',
    message: err.message || 'An unexpected error occurred.',
  });
}

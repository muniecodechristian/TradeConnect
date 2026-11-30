import { Request, Response, NextFunction } from 'express';
import { InsufficientCreditsError } from '../utils/errors/InsufficientCreditsError';
import { PortfolioLimitError } from '../utils/errors/PortfolioLimitError';
import { TradeNotFoundError } from '../utils/errors/TradeNotFoundError';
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

  if (err instanceof PortfolioLimitError) {
    res.status(403).json({
      error: 'Forbidden',
      code: err.code,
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

  if (err.status === 413) {
    res.status(413).json({
      error: 'Payload Too Large',
      message: err.message || 'The requested candle range is too large.',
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
  const isServerError = statusCode >= 500;
  res.status(statusCode).json({
    error: isServerError ? 'Internal Server Error' : err.name || 'Request Error',
    message: isServerError ? 'An unexpected error occurred.' : err.message || 'The request could not be completed.',
  });
}

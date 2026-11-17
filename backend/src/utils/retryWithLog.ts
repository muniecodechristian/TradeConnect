import { logger } from '../infrastructure/web/middlewares/logger';

export interface RetryOptions {
  /**
   * Meaningful name of the operation being executed, used in structured logs.
   */
  taskName?: string;
  /**
   * Maximum number of attempts including the initial one.
   * Default: 3
   */
  maxAttempts?: number;
  /**
   * Base delay in milliseconds for the first retry.
   * Default: 500ms
   */
  initialDelayMs?: number;
  /**
   * Upper bound for the exponential backoff delay in milliseconds.
   * Default: 10,000ms
   */
  maxDelayMs?: number;
  /**
   * Multiplier applied to the delay on each subsequent attempt.
   * Default: 2
   */
  backoffFactor?: number;
  /**
   * Whether to inject full jitter to avoid the thundering herd problem.
   * Default: true
   */
  jitter?: boolean;
  /**
   * Contextual metadata merged into log entries for observability.
   */
  context?: Record<string, unknown>;
  /**
   * Custom predicate to determine whether an error is retryable.
   * Return false to abort retries immediately (e.g. 400 Bad Request, InsufficientCreditsError).
   */
  retryIf?: (error: unknown, attempt: number) => boolean;
}

/**
 * Standard check for non-retryable client errors or permanent failures.
 */
function defaultIsRetryable(error: unknown): boolean {
  if (typeof error === 'object' && error !== null) {
    const err = error as Record<string, unknown>;
    
    // HTTP client errors (4xx except 429 Too Many Requests / 408 Timeout) are non-retryable
    const status = Number(err.status ?? err.statusCode);
    if (Number.isInteger(status) && status >= 400 && status < 500 && status !== 429 && status !== 408) {
      return false;
    }

    // Domain exceptions like InsufficientCredits or NotFound are not transient
    if (err.name === 'InsufficientCreditsError' || err.name === 'TradeNotFoundError') {
      return false;
    }
  }
  return true;
}

/**
 * Calculate the backoff delay for a given attempt with optional full jitter.
 */
function calculateDelay(attempt: number, options: Required<Pick<RetryOptions, 'initialDelayMs' | 'maxDelayMs' | 'backoffFactor' | 'jitter'>>): number {
  const exponential = options.initialDelayMs * Math.pow(options.backoffFactor, attempt - 1);
  const capped = Math.min(exponential, options.maxDelayMs);

  if (!options.jitter) {
    return capped;
  }

  // Full jitter: uniformly distributed between 0 and capped delay
  return Math.floor(Math.random() * capped);
}

function delayPromise(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Senior-level retry wrapper with exponential backoff, jitter, and structured Winston logging.
 *
 * @example
 * const result = await retryWithLog(
 *   () => binanceApi.fetchCandles(symbol),
 *   { taskName: 'Binance:fetchCandles', maxAttempts: 4, context: { symbol } }
 * );
 */
export async function retryWithLog<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const taskName = options.taskName ?? 'anonymous_task';
  const maxAttempts = Math.max(1, options.maxAttempts ?? 3);
  const initialDelayMs = Math.max(50, options.initialDelayMs ?? 500);
  const maxDelayMs = Math.max(initialDelayMs, options.maxDelayMs ?? 10_000);
  const backoffFactor = Math.max(1, options.backoffFactor ?? 2);
  const jitter = options.jitter ?? true;
  const retryIf = options.retryIf ?? defaultIsRetryable;
  const context = options.context ?? {};

  const startTime = Date.now();

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await operation();
      
      if (attempt > 1) {
        const totalDuration = Date.now() - startTime;
        logger.info(`[RETRY:SUCCESS] Task "${taskName}" succeeded on attempt ${attempt}/${maxAttempts} (total ${totalDuration}ms)`, {
          taskName,
          attempt,
          totalDuration,
          ...context,
        });
      }

      return result;
    } catch (error) {
      const isLastAttempt = attempt >= maxAttempts;
      const canRetry = !isLastAttempt && retryIf(error, attempt);

      const errorMessage = error instanceof Error ? error.message : String(error);
      const errorStack = error instanceof Error ? error.stack : undefined;

      if (!canRetry) {
        const totalDuration = Date.now() - startTime;
        const reason = isLastAttempt ? 'Exhausted maximum retry attempts' : 'Error deemed non-retryable';

        logger.error(`[RETRY:FAILED] Task "${taskName}" failed after ${attempt} attempt(s): ${reason}. Error: ${errorMessage}`, {
          taskName,
          attempt,
          maxAttempts,
          totalDuration,
          errorMessage,
          errorStack,
          ...context,
        });

        throw error;
      }

      const backoffDelay = calculateDelay(attempt, { initialDelayMs, maxDelayMs, backoffFactor, jitter });

      logger.warn(`[RETRY:ATTEMPT] Task "${taskName}" failed attempt ${attempt}/${maxAttempts}. Retrying in ${backoffDelay}ms... Error: ${errorMessage}`, {
        taskName,
        attempt,
        nextDelayMs: backoffDelay,
        errorMessage,
        ...context,
      });

      await delayPromise(backoffDelay);
    }
  }

  // Fallback (unreachable given loop throw, satisfies TypeScript)
  throw new Error(`[RETRY:FATAL] Task "${taskName}" unexpectedly terminated retry loop.`);
}


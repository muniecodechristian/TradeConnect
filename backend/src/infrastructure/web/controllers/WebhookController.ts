import { Request, Response, NextFunction } from 'express';
import { recordMetaTraderTradeUseCase } from '../../../config/container';
import { logger } from '../middlewares/logger';

export class WebhookController {
  public async handleMetaTrader(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body;
      logger.info(`Received MetaTrader webhook: ${JSON.stringify(body)}`);

      // In MT4/MT5 webhook payload:
      // Can pass userId in URL query ?userId=... or in body.userId
      const userId = (req.query.userId as string) || body.userId;

      if (!userId) {
        res.status(400).json({
          error: 'Bad Request',
          message: 'userId is required (either in query parameter or request body).',
        });
        return;
      }

      const trade = await recordMetaTraderTradeUseCase.execute({
        userId,
        entry: body.entry || body.action || 'OUT',
        ticket: body.ticket || body.orderId || body.deal,
        symbol: body.symbol || 'EURUSD',
        type: body.type || body.cmd || body.side || 'BUY',
        openPrice: Number(body.openPrice || body.entryPrice || body.price || 0),
        closePrice: body.closePrice !== undefined ? Number(body.closePrice) : undefined,
        volume: Number(body.volume || body.lots || 0.1),
        profit: Number(body.profit || 0),
        commission: Number(body.commission || 0),
        swap: Number(body.swap || 0),
        openTime: body.openTime || body.timeOpen,
        closeTime: body.closeTime || body.timeClose,
        comment: body.comment || body.notes,
        setup: body.setup || 'MetaTrader 4/5 EA Webhook',
      });

      if (!trade) {
        res.status(200).json({
          message: 'Webhook received. Position opening event ignored (only entry="OUT" is processed).',
        });
        return;
      }

      res.status(201).json({
        message: 'MetaTrader trade position recorded successfully with Net PnL calculation.',
        trade: trade.toJSON(),
      });
    } catch (err) {
      next(err);
    }
  }
}

export const webhookController = new WebhookController();

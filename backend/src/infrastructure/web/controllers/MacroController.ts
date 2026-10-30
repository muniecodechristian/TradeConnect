import { Request, Response, NextFunction } from 'express';
import { getMacroDataUseCase, macroAdapter } from '../../../config/container';

export class MacroController {
  public async getOverview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const from = req.query.from ? String(req.query.from) : undefined;
      const to = req.query.to ? String(req.query.to) : undefined;

      const data = await getMacroDataUseCase.execute(from, to);
      res.status(200).json(data);
    } catch (err) {
      next(err);
    }
  }

  public async getRates(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rates = await macroAdapter.getRates();
      res.status(200).json(rates);
    } catch (err) {
      next(err);
    }
  }

  public async getCalendar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const from = req.query.from ? String(req.query.from) : undefined;
      const to = req.query.to ? String(req.query.to) : undefined;

      const events = await macroAdapter.getCalendar(from, to);
      res.status(200).json(events.map((e) => e.toJSON()));
    } catch (err) {
      next(err);
    }
  }
}

export const macroController = new MacroController();

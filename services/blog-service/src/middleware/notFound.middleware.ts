import { Request, Response, NextFunction } from 'express';
import { NotFoundError } from './error.middleware';

/**
 * 404 Not Found middleware
 * Handles requests to non-existent routes
 */
export const notFoundHandler = (req: Request, res: Response, next: NextFunction): void => {
  const message = `Route ${req.originalUrl} not found on this server`;
  next(new NotFoundError(message));
};

export default notFoundHandler;
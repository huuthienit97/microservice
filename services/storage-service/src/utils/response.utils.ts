import { Request, Response } from 'express';

export function sendError(res: Response, statusCode: number, code: string, message: string): void {
  res.status(statusCode).json({
    success: false,
    error: { code, message },
    timestamp: new Date().toISOString(),
  });
}

export function ensureAuthenticated(req: Request, res: Response): boolean {
  if (!req.user) {
    sendError(res, 401, 'AUTHENTICATION_REQUIRED', 'User authentication required');
    return false;
  }
  return true;
}



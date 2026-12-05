import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger.js';

/**
 * @description handle errors in the application
 * @param err error object
 * @param req request object
 * @param res response object
 * @param next next function
 */
export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error({
    err: err,
    errorName: err?.name,
    errorMessage: err?.message,
  }, 'Global Error Handler captured an error');

  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};

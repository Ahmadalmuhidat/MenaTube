import { Request, Response, NextFunction } from 'express';
import { createClerkClient } from '@clerk/clerk-sdk-node';
import logger from '../config/logger.js';

const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

export interface AuthRequest extends Request {
  auth?: {
    userId: string;
  };
}

/**
 * @description require authentication for the request
 * @param req request object
 * @param res response object
 * @param next next function
 */
export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    // Verify the session token
    const verifiedToken = await clerkClient.verifyToken(token);
    const userId = verifiedToken.sub;
    
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }

    // Attach user ID to the request
    req.auth = { userId };
    next();
  } catch (error: any) {
    logger.error({
      err: error,
      errorName: error?.name,
      errorMessage: error?.message,
      reason: error?.reason,
    }, 'Auth Middleware Error');
    res.status(401).json({ error: 'Unauthorized: Authentication failed' });
  }
};

/**
 * @description optional authentication for the request
 * @param req request object
 * @param res response object
 * @param next next function
 */
export const optionalAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    if (!token || token === 'null' || token === 'undefined') {
      return next();
    }

    const verifiedToken = await clerkClient.verifyToken(token);
    const userId = verifiedToken.sub;
    
    if (userId) {
      req.auth = { userId };
    }
    
    next();
  } catch (error) {
    // If token verification fails, we still allow the request but without a user
    logger.warn({ err: error }, 'Optional Auth Token Verification Failed');
    next();
  }
};

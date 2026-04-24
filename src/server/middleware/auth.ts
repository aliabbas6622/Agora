import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import express from 'express';

export interface AuthRequest extends express.Request {
  user?: { userId: string };
}

export const protect = (req: AuthRequest, res: express.Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { userId: string };
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

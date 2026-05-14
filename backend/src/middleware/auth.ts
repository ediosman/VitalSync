import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db, addAuditLog } from '../data/database';

export interface AuthRequest extends Request {
  user?: { id: string; role: string; email: string };
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = db.users.find(u => u.id === decoded.id);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = { id: user.id, role: user.role, email: user.email };
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!roles.includes(req.user?.role || '')) {
      return res.status(403).json({ error: 'Access denied' });
    }
    next();
  };
}

// Doctors must be verified to access doctor features
export function requireVerified(req: AuthRequest, res: Response, next: NextFunction) {
  const user = db.users.find(u => u.id === req.user?.id);
  if (!user) return res.status(401).json({ error: 'Not found' });
  if (user.role === 'doctor' && !user.isVerified) {
    return res.status(403).json({
      error: 'UNVERIFIED_DOCTOR',
      message: 'Your account is pending verification. You will be notified once approved.',
      verificationStatus: user.verificationStatus,
    });
  }
  next();
}

export function auditLog(action: string, resource: string) {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (req.user) addAuditLog(req.user.id, action, resource, JSON.stringify(req.body || {}), req.ip || '');
    next();
  };
}

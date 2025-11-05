import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { hasPermission, requireRole, PERMISSIONS } from '../lib/rbac';

export function requirePermission(permission: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    if (!hasPermission(req.user.role, permission)) {
      return res.status(403).json({
        code: 'FORBIDDEN',
        message: 'Insufficient permissions',
      });
    }

    next();
  };
}

export function requireRoles(...allowedRoles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        code: 'FORBIDDEN',
        message: 'Insufficient permissions',
      });
    }

    next();
  };
}

// Common permission checks
export const requireAdmin = requireRoles('owner', 'admin');
export const requireProductsWrite = requirePermission(PERMISSIONS.PRODUCTS_WRITE);
export const requireOrdersWrite = requirePermission(PERMISSIONS.ORDERS_WRITE);
export const requireSettingsWrite = requirePermission(PERMISSIONS.SETTINGS_WRITE);


import type { Request, Response, NextFunction } from 'express'
import { Role } from '@prisma/client'

export const requireRole = (...allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const userRole = req.user?.role

    if (!userRole || !allowedRoles.includes(userRole)) {
      return res.status(403).json({
        error: 'Access denied. You do not have permission for this action.'
      })
    }

    next()
  }
}
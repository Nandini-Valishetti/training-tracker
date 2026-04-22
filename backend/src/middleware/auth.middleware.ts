import { type Request, type Response, type NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { type Role } from '@prisma/client'

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : null
  const token = bearerToken || req.cookies.token

  if (!token) {
    return res.status(401).json({ message: 'Unauthorized: No token found' })
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
      id: string
      role: Role
      }

    req.user = {
      id: decoded.id,
      role: decoded.role
    }

    next()
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
}

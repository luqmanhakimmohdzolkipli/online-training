import type { Request, Response, NextFunction } from 'express'
import type { Role } from '@prisma/client'
import { verifyToken, type JwtPayload } from '../lib/auth.js'
import { prisma } from '../lib/prisma.js'

export type AuthedRequest = Request & {
  user?: JwtPayload & { id: string; name: string; department: string }
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  try {
    const payload = verifyToken(header.slice(7))
    const user = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }
    req.user = {
      id: user.id,
      sub: user.id,
      role: user.role,
      workId: user.workId,
      name: user.name,
      department: user.department,
    }
    next()
  } catch {
    res.status(401).json({ error: 'Unauthorized' })
  }
}

export function requireRoles(...roles: Role[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Forbidden' })
      return
    }
    next()
  }
}

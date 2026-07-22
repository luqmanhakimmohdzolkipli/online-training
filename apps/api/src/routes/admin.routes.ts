import { Router } from 'express'
import { z } from 'zod'
import { Role } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { hashPassword } from '../lib/auth.js'
import { requireAuth, requireRoles, type AuthedRequest } from '../middleware/auth.js'
import { param } from '../lib/params.js'

export const adminRouter = Router()

adminRouter.use(requireAuth, requireRoles(Role.ADMIN))

adminRouter.get('/users', async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      workId: true,
      ic: true,
      department: true,
      role: true,
      createdAt: true,
      _count: { select: { enrollments: true, quizAttempts: true, modules: true } },
    },
  })
  res.json(users)
})

const updateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  department: z.string().min(2).max(120).optional(),
  role: z.nativeEnum(Role).optional(),
})

adminRouter.patch('/users/:id', async (req: AuthedRequest, res) => {
  const parsed = updateSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }

  const user = await prisma.user.findUnique({ where: { id: param(req.params.id) } })
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }

  // Prevent demoting the last admin
  if (parsed.data.role && parsed.data.role !== Role.ADMIN && user.role === Role.ADMIN) {
    const adminCount = await prisma.user.count({ where: { role: Role.ADMIN } })
    if (adminCount <= 1) {
      res.status(400).json({ error: 'Cannot demote the last admin' })
      return
    }
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: parsed.data,
    select: {
      id: true,
      name: true,
      workId: true,
      ic: true,
      department: true,
      role: true,
      createdAt: true,
    },
  })
  res.json(updated)
})

const resetSchema = z.object({
  password: z.string().min(8).max(128),
})

adminRouter.post('/users/:id/reset-password', async (req, res) => {
  const parsed = resetSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Password min 8 characters required' })
    return
  }
  const user = await prisma.user.findUnique({ where: { id: param(req.params.id) } })
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.password) },
  })
  res.json({ ok: true })
})

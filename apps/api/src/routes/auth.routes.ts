import { z } from 'zod'
import { Router } from 'express'
import { Role } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import {
  hashPassword,
  verifyPassword,
  signToken,
  isValidMalaysianIc,
  normalizeIc,
} from '../lib/auth.js'
import { requireAuth, type AuthedRequest } from '../middleware/auth.js'

const registerSchema = z.object({
  name: z.string().min(2).max(120),
  workId: z.string().min(2).max(64),
  ic: z.string().min(12).max(14),
  department: z.string().min(2).max(120),
  password: z.string().min(8).max(128),
  /** Public self-register: employee or trainer only. Admin stays seeded. */
  role: z.enum([Role.EMPLOYEE, Role.TRAINER]).default(Role.EMPLOYEE),
})

const loginSchema = z.object({
  workId: z.string().min(1),
  password: z.string().min(1),
})

export const authRouter = Router()

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }

  const { name, workId, department, password, role } = parsed.data
  if (!isValidMalaysianIc(parsed.data.ic)) {
    res.status(400).json({ error: 'IC must be a valid 12-digit Malaysian NRIC' })
    return
  }
  const ic = normalizeIc(parsed.data.ic)

  const existing = await prisma.user.findFirst({
    where: { OR: [{ workId }, { ic }] },
  })
  if (existing) {
    res.status(409).json({ error: 'Work ID or IC already registered' })
    return
  }

  const user = await prisma.user.create({
    data: {
      name,
      workId,
      ic,
      department,
      passwordHash: await hashPassword(password),
      role,
    },
  })

  const token = signToken({ sub: user.id, role: user.role, workId: user.workId })
  res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      workId: user.workId,
      ic: user.ic,
      department: user.department,
      role: user.role,
    },
  })
})

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Work ID and password required' })
    return
  }

  const user = await prisma.user.findUnique({ where: { workId: parsed.data.workId } })
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    res.status(401).json({ error: 'Invalid work ID or password' })
    return
  }

  const token = signToken({ sub: user.id, role: user.role, workId: user.workId })
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      workId: user.workId,
      ic: user.ic,
      department: user.department,
      role: user.role,
    },
  })
})

authRouter.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } })
  if (!user) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  res.json({
    id: user.id,
    name: user.name,
    workId: user.workId,
    ic: user.ic,
    department: user.department,
    role: user.role,
  })
})

const profileSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  department: z.string().min(2).max(120).optional(),
})

authRouter.patch('/profile', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = profileSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }
  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: parsed.data,
  })
  res.json({
    id: user.id,
    name: user.name,
    workId: user.workId,
    ic: user.ic,
    department: user.department,
    role: user.role,
  })
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
})

authRouter.post('/change-password', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = changePasswordSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Current password and new password (min 8) required' })
    return
  }
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } })
  if (!user || !(await verifyPassword(parsed.data.currentPassword, user.passwordHash))) {
    res.status(400).json({ error: 'Current password incorrect' })
    return
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.newPassword) },
  })
  res.json({ ok: true })
})

/** Self-service reset: work ID + IC verify (no email assumed for internal deploy). */
const resetPasswordSchema = z.object({
  workId: z.string().min(1),
  ic: z.string().min(12).max(14),
  newPassword: z.string().min(8).max(128),
})

authRouter.post('/reset-password', async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: 'Work ID, IC, and new password (min 8) required' })
    return
  }
  if (!isValidMalaysianIc(parsed.data.ic)) {
    res.status(400).json({ error: 'IC must be a valid 12-digit Malaysian NRIC' })
    return
  }
  const ic = normalizeIc(parsed.data.ic)
  const user = await prisma.user.findUnique({ where: { workId: parsed.data.workId } })
  if (!user || user.ic !== ic) {
    res.status(400).json({ error: 'Work ID and IC do not match' })
    return
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.newPassword) },
  })
  res.json({ ok: true })
})

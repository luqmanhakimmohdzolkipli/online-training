import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import path from 'node:path'
import { Role } from '@prisma/client'
import { authRouter } from './routes/auth.routes.js'
import { modulesRouter } from './routes/modules.routes.js'
import { quizRouter } from './routes/quiz.routes.js'
import { dashboardRouter } from './routes/dashboard.routes.js'
import { adminRouter } from './routes/admin.routes.js'
import { reportsRouter } from './routes/reports.routes.js'
import { requireAuth, type AuthedRequest } from './middleware/auth.js'
import { prisma } from './lib/prisma.js'
import { param } from './lib/params.js'
import {
  assertStorageConfig,
  createDownloadUrl,
  createLocalReadStream,
  getStorageDriver,
  objectExists,
} from './lib/storage.js'
import { getCompressMode } from './lib/compress.js'

export function createApp() {
  const databaseUrl = process.env.DATABASE_URL ?? ''
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required (Postgres). See apps/api/.env.example and DEPLOY.md')
  }
  if (databaseUrl.startsWith('file:')) {
    throw new Error(
      'SQLite (file:) is no longer supported. Set DATABASE_URL to your Neon Postgres URL. See DEPLOY.md',
    )
  }

  assertStorageConfig()

  const app = express()
  app.set('trust proxy', 1)

  const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  )

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true)
          return
        }
        if (allowedOrigins.length > 0) {
          callback(null, allowedOrigins.includes(origin))
          return
        }
        // No allowlist set: localhost only (dev safety)
        callback(null, /^https?:\/\/localhost:\d+$/.test(origin))
      },
      credentials: true,
    }),
  )

  app.use(express.json({ limit: '2mb' }))

  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 400,
    standardHeaders: true,
    legacyHeaders: false,
  })
  app.use(globalLimiter)

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many auth attempts. Try again later.' },
  })

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'online-training-api',
      storage: getStorageDriver(),
      compress: getCompressMode(),
    })
  })

  app.use('/api/auth', authLimiter, authRouter)
  app.use('/api/modules', modulesRouter)
  app.use('/api/quiz', quizRouter)
  app.use('/api/dashboard', dashboardRouter)
  app.use('/api/admin', adminRouter)
  app.use('/api/reports', reportsRouter)

  app.get('/api/files/:filename', requireAuth, async (req: AuthedRequest, res) => {
    const filename = path.basename(param(req.params.filename))
    const material = await prisma.material.findFirst({
      where: { filePath: filename },
      include: { module: { select: { id: true, creatorId: true, status: true } } },
    })
    if (!material) {
      res.status(404).json({ error: 'File not found' })
      return
    }

    const isStaff =
      req.user!.role === Role.ADMIN ||
      (req.user!.role === Role.TRAINER && material.module.creatorId === req.user!.id)

    if (!isStaff) {
      if (material.module.status !== 'PUBLISHED') {
        res.status(404).json({ error: 'File not found' })
        return
      }
      const enrollment = await prisma.enrollment.findUnique({
        where: { userId_moduleId: { userId: req.user!.id, moduleId: material.module.id } },
      })
      if (!enrollment) {
        res.status(403).json({ error: 'Enroll in the module to access this file' })
        return
      }
    }

    if (!(await objectExists(filename))) {
      res.status(404).json({ error: 'File missing in storage' })
      return
    }

    // R2: signed URL (Vercel Hobby ~4.5MB response cap — cannot proxy mid PDFs)
    if (getStorageDriver() === 'r2') {
      const url = await createDownloadUrl(filename, material.fileName)
      res.json({ url, expiresIn: 120 })
      return
    }

    res.setHeader('Content-Type', material.mimeType)
    res.setHeader('Content-Disposition', `inline; filename="${material.fileName}"`)
    createLocalReadStream(filename).pipe(res)
  })

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = err instanceof Error ? err.message : 'Server error'
    res.status(400).json({ error: message })
  })

  return app
}

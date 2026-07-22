import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { Router } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { ModuleStatus, QuestionType, Role } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireAuth, requireRoles, type AuthedRequest } from '../middleware/auth.js'
import {
  assertTrainingFileMagic,
  assertTrainingFileMagicFromBuffer,
} from '../lib/fileMagic.js'
import {
  createUploadUrl,
  deleteObject,
  getObjectBuffer,
  getStorageDriver,
  makeObjectKey,
  objectExists,
  putObject,
  readObjectHead,
} from '../lib/storage.js'
import { compressTrainingFile } from '../lib/compress.js'
import { param } from '../lib/params.js'

const maxMb = Number(process.env.MAX_FILE_MB ?? 50)
const maxBytes = maxMb * 1024 * 1024

function localUploadDir(): string {
  if (process.env.UPLOAD_DIR?.trim()) return path.resolve(process.env.UPLOAD_DIR.trim())
  // Vercel serverless FS is not writable under /var/task
  if (process.env.VERCEL) return path.join(os.tmpdir(), 'ot-uploads')
  return path.resolve('./uploads')
}

const allowedMimes = [
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]

function isAllowedTrainingFile(fileName: string, mimeType: string) {
  const ext = path.extname(fileName).toLowerCase()
  return allowedMimes.includes(mimeType) || ['.pdf', '.ppt', '.pptx'].includes(ext)
}

/** Local disk multipart only. R2 uses presign → client PUT → complete (Vercel body limit). */
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      try {
        const dir = localUploadDir()
        fs.mkdirSync(dir, { recursive: true })
        cb(null, dir)
      } catch (e) {
        cb(e as Error, '')
      }
    },
    filename: (_req, file, cb) => cb(null, makeObjectKey(file.originalname)),
  }),
  limits: { fileSize: maxBytes },
  fileFilter: (_req, file, cb) => {
    if (isAllowedTrainingFile(file.originalname, file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('Only PDF and PowerPoint files allowed'))
    }
  },
})

const presignSchema = z.object({
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(200),
  fileSize: z.number().int().positive().max(maxBytes),
})

const completeSchema = z.object({
  key: z.string().min(1).max(255),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(200),
  fileSize: z.number().int().positive().max(maxBytes),
})

const moduleSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(2000).optional(),
  passMark: z.number().int().min(1).max(100).optional(),
  maxAttempts: z.number().int().min(1).max(20).optional(),
})

const questionSchema = z.object({
  type: z.nativeEnum(QuestionType),
  prompt: z.string().min(1),
  options: z.unknown().optional(),
  answer: z.unknown(),
  points: z.number().int().min(1).max(100).optional(),
  explanation: z.string().optional(),
  sortOrder: z.number().int().optional(),
})

export const modulesRouter = Router()

modulesRouter.use(requireAuth)

modulesRouter.get('/', async (req: AuthedRequest, res) => {
  const isTrainer = req.user!.role === Role.TRAINER || req.user!.role === Role.ADMIN
  const modules = await prisma.trainingModule.findMany({
    where: isTrainer
      ? req.user!.role === Role.ADMIN
        ? undefined
        : { creatorId: req.user!.id }
      : { status: ModuleStatus.PUBLISHED },
    include: {
      materials: true,
      _count: { select: { questions: true, enrollments: true } },
      creator: { select: { id: true, name: true } },
    },
    orderBy: { updatedAt: 'desc' },
  })

  if (!isTrainer) {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: req.user!.id },
    })
    const attempts = await prisma.quizAttempt.findMany({
      where: { userId: req.user!.id, submittedAt: { not: null } },
      orderBy: { submittedAt: 'desc' },
    })
    const bestByModule = new Map<string, (typeof attempts)[number]>()
    for (const a of attempts) {
      const prev = bestByModule.get(a.moduleId)
      if (!prev || a.percent > prev.percent) bestByModule.set(a.moduleId, a)
    }

    res.json(
      modules.map((m) => ({
        ...m,
        enrollment: enrollments.find((e) => e.moduleId === m.id) ?? null,
        bestAttempt: bestByModule.get(m.id) ?? null,
        attemptCount: attempts.filter((a) => a.moduleId === m.id).length,
      })),
    )
    return
  }

  res.json(modules)
})

modulesRouter.get('/:id', async (req: AuthedRequest, res) => {
  const module = await prisma.trainingModule.findUnique({
    where: { id: param(req.params.id) },
    include: {
      materials: true,
      questions: { orderBy: { sortOrder: 'asc' } },
      creator: { select: { id: true, name: true } },
    },
  })
  if (!module) {
    res.status(404).json({ error: 'Module not found' })
    return
  }

  const isStaff = req.user!.role === Role.TRAINER || req.user!.role === Role.ADMIN
  if (!isStaff && module.status !== ModuleStatus.PUBLISHED) {
    res.status(404).json({ error: 'Module not found' })
    return
  }
  if (req.user!.role === Role.TRAINER && module.creatorId !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden' })
    return
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_moduleId: { userId: req.user!.id, moduleId: module.id } },
  })

  const attempts = await prisma.quizAttempt.findMany({
    where: { userId: req.user!.id, moduleId: module.id, submittedAt: { not: null } },
    orderBy: { submittedAt: 'desc' },
  })
  const bestAttempt = attempts.reduce<(typeof attempts)[number] | null>((acc, cur) => {
    if (!acc || cur.percent > acc.percent) return cur
    return acc
  }, null)

  res.json({
    ...module,
    questionCount: module.questions.length,
    questions: isStaff
      ? module.questions.map((q) => ({
          ...q,
          options: JSON.parse(q.optionsJson),
          answer: JSON.parse(q.answerJson),
        }))
      : undefined,
    enrollment,
    attemptCount: attempts.length,
    bestAttempt: bestAttempt
      ? { id: bestAttempt.id, percent: bestAttempt.percent, status: bestAttempt.status }
      : null,
  })
})

modulesRouter.post('/', requireRoles(Role.TRAINER, Role.ADMIN), async (req: AuthedRequest, res) => {
  const parsed = moduleSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }
  const module = await prisma.trainingModule.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description ?? '',
      passMark: parsed.data.passMark ?? 80,
      maxAttempts: parsed.data.maxAttempts ?? 3,
      creatorId: req.user!.id,
    },
  })
  res.status(201).json(module)
})

modulesRouter.patch('/:id', requireRoles(Role.TRAINER, Role.ADMIN), async (req: AuthedRequest, res) => {
  const module = await prisma.trainingModule.findUnique({ where: { id: param(req.params.id) } })
  if (!module) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  if (req.user!.role === Role.TRAINER && module.creatorId !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden' })
    return
  }

  const parsed = moduleSchema.partial().extend({
    status: z.nativeEnum(ModuleStatus).optional(),
  }).safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }

  if (parsed.data.status === ModuleStatus.PUBLISHED) {
    const qCount = await prisma.question.count({ where: { moduleId: module.id } })
    const mCount = await prisma.material.count({ where: { moduleId: module.id } })
    if (qCount < 1 || mCount < 1) {
      res.status(400).json({ error: 'Need at least 1 material and 1 question to publish' })
      return
    }
  }

  const updated = await prisma.trainingModule.update({
    where: { id: module.id },
    data: parsed.data,
  })
  res.json(updated)
})

async function assertModuleWriteAccess(req: AuthedRequest, moduleId: string) {
  const module = await prisma.trainingModule.findUnique({ where: { id: moduleId } })
  if (!module) return { ok: false as const, error: 'Not found', status: 404 as const }
  if (req.user!.role === Role.TRAINER && module.creatorId !== req.user!.id) {
    return { ok: false as const, error: 'Forbidden', status: 403 as const }
  }
  return { ok: true as const, module }
}

modulesRouter.post(
  '/:id/materials/presign',
  requireRoles(Role.TRAINER, Role.ADMIN),
  async (req: AuthedRequest, res) => {
    if (getStorageDriver() !== 'r2') {
      res.status(400).json({ error: 'Presign requires STORAGE_DRIVER=r2' })
      return
    }
    const access = await assertModuleWriteAccess(req, param(req.params.id))
    if (!access.ok) {
      res.status(access.status).json({ error: access.error })
      return
    }

    const parsed = presignSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() })
      return
    }
    if (!isAllowedTrainingFile(parsed.data.fileName, parsed.data.mimeType)) {
      res.status(400).json({ error: 'Only PDF and PowerPoint files allowed' })
      return
    }

    const key = makeObjectKey(parsed.data.fileName)
    const { uploadUrl, headers } = await createUploadUrl(key, parsed.data.mimeType)
    res.json({ key, uploadUrl, headers })
  },
)

modulesRouter.post(
  '/:id/materials/complete',
  requireRoles(Role.TRAINER, Role.ADMIN),
  async (req: AuthedRequest, res) => {
    if (getStorageDriver() !== 'r2') {
      res.status(400).json({ error: 'Complete requires STORAGE_DRIVER=r2' })
      return
    }
    const access = await assertModuleWriteAccess(req, param(req.params.id))
    if (!access.ok) {
      res.status(access.status).json({ error: access.error })
      return
    }

    const parsed = completeSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() })
      return
    }
    if (!isAllowedTrainingFile(parsed.data.fileName, parsed.data.mimeType)) {
      res.status(400).json({ error: 'Only PDF and PowerPoint files allowed' })
      return
    }
    if (path.basename(parsed.data.key) !== parsed.data.key) {
      res.status(400).json({ error: 'Invalid key' })
      return
    }
    if (!(await objectExists(parsed.data.key))) {
      res.status(400).json({ error: 'Upload not found in storage — PUT to presigned URL first' })
      return
    }

    try {
      const head = await readObjectHead(parsed.data.key, 8)
      assertTrainingFileMagicFromBuffer(head, parsed.data.fileName)
    } catch (e) {
      await deleteObject(parsed.data.key)
      res.status(400).json({ error: e instanceof Error ? e.message : 'Invalid file' })
      return
    }

    const original = await getObjectBuffer(parsed.data.key)
    const compressed = await compressTrainingFile(original, parsed.data.fileName)
    if (compressed.changed) {
      await putObject(parsed.data.key, compressed.buffer, parsed.data.mimeType)
    }

    const material = await prisma.material.create({
      data: {
        moduleId: access.module.id,
        fileName: parsed.data.fileName,
        mimeType: parsed.data.mimeType,
        filePath: parsed.data.key,
        fileSize: compressed.finalSize,
      },
    })
    res.status(201).json({
      ...material,
      compress: {
        mode: compressed.mode,
        originalSize: compressed.originalSize,
        finalSize: compressed.finalSize,
        changed: compressed.changed,
      },
    })
  },
)

modulesRouter.post(
  '/:id/materials',
  requireRoles(Role.TRAINER, Role.ADMIN),
  (req, res, next) => {
    if (getStorageDriver() !== 'local') {
      res.status(400).json({
        error: 'Multipart upload only when STORAGE_DRIVER=local. Use /materials/presign then /materials/complete.',
      })
      return
    }
    upload.single('file')(req, res, next)
  },
  async (req: AuthedRequest, res) => {
    const access = await assertModuleWriteAccess(req, param(req.params.id))
    if (!access.ok) {
      res.status(access.status).json({ error: access.error })
      return
    }
    if (!req.file) {
      res.status(400).json({ error: 'File required' })
      return
    }

    const full = path.join(localUploadDir(), req.file.filename)
    try {
      assertTrainingFileMagic(full, req.file.originalname)
    } catch (e) {
      fs.unlinkSync(full)
      res.status(400).json({ error: e instanceof Error ? e.message : 'Invalid file' })
      return
    }

    const original = fs.readFileSync(full)
    const compressed = await compressTrainingFile(original, req.file.originalname)
    if (compressed.changed) {
      fs.writeFileSync(full, compressed.buffer)
    }

    const material = await prisma.material.create({
      data: {
        moduleId: access.module.id,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        filePath: req.file.filename,
        fileSize: compressed.finalSize,
      },
    })
    res.status(201).json({
      ...material,
      compress: {
        mode: compressed.mode,
        originalSize: compressed.originalSize,
        finalSize: compressed.finalSize,
        changed: compressed.changed,
      },
    })
  },
)

modulesRouter.delete('/:id/materials/:mid', requireRoles(Role.TRAINER, Role.ADMIN), async (req: AuthedRequest, res) => {
  const access = await assertModuleWriteAccess(req, param(req.params.id))
  if (!access.ok) {
    res.status(access.status).json({ error: access.error })
    return
  }
  const material = await prisma.material.findFirst({
    where: { id: param(req.params.mid), moduleId: access.module.id },
  })
  if (!material) {
    res.status(404).json({ error: 'Material not found' })
    return
  }
  await prisma.material.delete({ where: { id: material.id } })
  await deleteObject(material.filePath)
  res.status(204).send()
})

modulesRouter.post('/:id/questions', requireRoles(Role.TRAINER, Role.ADMIN), async (req: AuthedRequest, res) => {
  const module = await prisma.trainingModule.findUnique({ where: { id: param(req.params.id) } })
  if (!module) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  if (req.user!.role === Role.TRAINER && module.creatorId !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden' })
    return
  }

  const parsed = questionSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }

  const count = await prisma.question.count({ where: { moduleId: module.id } })
  const question = await prisma.question.create({
    data: {
      moduleId: module.id,
      type: parsed.data.type,
      prompt: parsed.data.prompt,
      optionsJson: JSON.stringify(parsed.data.options ?? []),
      answerJson: JSON.stringify(parsed.data.answer),
      points: parsed.data.points ?? 1,
      explanation: parsed.data.explanation ?? '',
      sortOrder: parsed.data.sortOrder ?? count,
    },
  })
  res.status(201).json({
    ...question,
    options: parsed.data.options ?? [],
    answer: parsed.data.answer,
  })
})

modulesRouter.patch('/:id/questions/:qid', requireRoles(Role.TRAINER, Role.ADMIN), async (req: AuthedRequest, res) => {
  const module = await prisma.trainingModule.findUnique({ where: { id: param(req.params.id) } })
  if (!module) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  if (req.user!.role === Role.TRAINER && module.creatorId !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden' })
    return
  }
  const existing = await prisma.question.findFirst({
    where: { id: param(req.params.qid), moduleId: module.id },
  })
  if (!existing) {
    res.status(404).json({ error: 'Question not found' })
    return
  }

  const parsed = questionSchema.partial().safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }

  const data: Record<string, unknown> = {}
  if (parsed.data.type !== undefined) data.type = parsed.data.type
  if (parsed.data.prompt !== undefined) data.prompt = parsed.data.prompt
  if (parsed.data.options !== undefined) data.optionsJson = JSON.stringify(parsed.data.options)
  if (parsed.data.answer !== undefined) data.answerJson = JSON.stringify(parsed.data.answer)
  if (parsed.data.points !== undefined) data.points = parsed.data.points
  if (parsed.data.explanation !== undefined) data.explanation = parsed.data.explanation
  if (parsed.data.sortOrder !== undefined) data.sortOrder = parsed.data.sortOrder

  const question = await prisma.question.update({
    where: { id: existing.id },
    data,
  })
  res.json({
    ...question,
    options: JSON.parse(question.optionsJson),
    answer: JSON.parse(question.answerJson),
  })
})

modulesRouter.delete('/:id/questions/:qid', requireRoles(Role.TRAINER, Role.ADMIN), async (req: AuthedRequest, res) => {
  const module = await prisma.trainingModule.findUnique({ where: { id: param(req.params.id) } })
  if (!module) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  if (req.user!.role === Role.TRAINER && module.creatorId !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden' })
    return
  }
  await prisma.question.delete({ where: { id: param(req.params.qid) } })
  res.status(204).send()
})

modulesRouter.post('/:id/enroll', async (req: AuthedRequest, res) => {
  const module = await prisma.trainingModule.findUnique({ where: { id: param(req.params.id) } })
  if (!module || module.status !== ModuleStatus.PUBLISHED) {
    res.status(404).json({ error: 'Module not found' })
    return
  }
  const enrollment = await prisma.enrollment.upsert({
    where: { userId_moduleId: { userId: req.user!.id, moduleId: module.id } },
    create: { userId: req.user!.id, moduleId: module.id },
    update: {},
  })
  res.json(enrollment)
})

modulesRouter.post('/:id/complete-material', async (req: AuthedRequest, res) => {
  const module = await prisma.trainingModule.findUnique({
    where: { id: param(req.params.id) },
    include: { _count: { select: { materials: true } } },
  })
  if (!module || module.status !== ModuleStatus.PUBLISHED) {
    res.status(404).json({ error: 'Module not found' })
    return
  }
  if (module._count.materials < 1) {
    res.status(400).json({ error: 'Module has no materials' })
    return
  }
  const enrollment = await prisma.enrollment.upsert({
    where: { userId_moduleId: { userId: req.user!.id, moduleId: module.id } },
    create: {
      userId: req.user!.id,
      moduleId: module.id,
      materialDone: true,
      materialDoneAt: new Date(),
    },
    update: { materialDone: true, materialDoneAt: new Date() },
  })
  res.json(enrollment)
})

modulesRouter.get('/:id/gradebook', requireRoles(Role.TRAINER, Role.ADMIN), async (req: AuthedRequest, res) => {
  const module = await prisma.trainingModule.findUnique({
    where: { id: param(req.params.id) },
    select: { id: true, title: true, passMark: true, maxAttempts: true, creatorId: true, status: true },
  })
  if (!module) {
    res.status(404).json({ error: 'Not found' })
    return
  }
  if (req.user!.role === Role.TRAINER && module.creatorId !== req.user!.id) {
    res.status(403).json({ error: 'Forbidden' })
    return
  }

  const enrollments = await prisma.enrollment.findMany({
    where: { moduleId: module.id },
    include: {
      user: { select: { id: true, name: true, workId: true, department: true } },
    },
    orderBy: { createdAt: 'asc' },
  })

  const attempts = await prisma.quizAttempt.findMany({
    where: { moduleId: module.id, submittedAt: { not: null } },
    orderBy: { submittedAt: 'desc' },
  })

  const rows = enrollments.map((e) => {
    const userAttempts = attempts.filter((a) => a.userId === e.userId)
    const best = userAttempts.reduce<(typeof attempts)[number] | null>((acc, cur) => {
      if (!acc || cur.percent > acc.percent) return cur
      return acc
    }, null)
    const latest = userAttempts[0] ?? null
    return {
      user: e.user,
      materialDone: e.materialDone,
      materialDoneAt: e.materialDoneAt,
      enrolledAt: e.createdAt,
      attemptCount: userAttempts.length,
      bestAttempt: best
        ? { id: best.id, percent: best.percent, status: best.status, submittedAt: best.submittedAt }
        : null,
      latestAttempt: latest
        ? { id: latest.id, percent: latest.percent, status: latest.status, submittedAt: latest.submittedAt }
        : null,
      attempts: userAttempts.map((a) => ({
        id: a.id,
        percent: a.percent,
        status: a.status,
        submittedAt: a.submittedAt,
      })),
    }
  })

  res.json({ module, learners: rows })
})

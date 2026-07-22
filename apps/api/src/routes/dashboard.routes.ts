import { Router } from 'express'
import { AttemptStatus, Role } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireAuth, requireRoles, type AuthedRequest } from '../middleware/auth.js'

export const dashboardRouter = Router()

dashboardRouter.use(requireAuth)

dashboardRouter.get('/employee', async (req: AuthedRequest, res) => {
  const enrollments = await prisma.enrollment.findMany({
    where: { userId: req.user!.id },
    include: {
      module: {
        select: {
          id: true,
          title: true,
          description: true,
          passMark: true,
          maxAttempts: true,
          status: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  })

  const attempts = await prisma.quizAttempt.findMany({
    where: { userId: req.user!.id, submittedAt: { not: null } },
    orderBy: { submittedAt: 'desc' },
  })

  const byModule = enrollments.map((e) => {
    const moduleAttempts = attempts.filter((a) => a.moduleId === e.moduleId)
    const best = moduleAttempts.reduce<(typeof attempts)[number] | null>((acc, cur) => {
      if (!acc || cur.percent > acc.percent) return cur
      return acc
    }, null)
    const latest = moduleAttempts[0] ?? null
    return {
      enrollment: e,
      module: e.module,
      materialDone: e.materialDone,
      attemptCount: moduleAttempts.length,
      bestAttempt: best,
      latestAttempt: latest,
      status: best?.status === AttemptStatus.PASSED
        ? 'PASSED'
        : moduleAttempts.length >= e.module.maxAttempts
          ? 'FAILED'
          : e.materialDone
            ? 'IN_PROGRESS'
            : 'NOT_STARTED',
    }
  })

  res.json({
    summary: {
      enrolled: enrollments.length,
      passed: byModule.filter((m) => m.status === 'PASSED').length,
      failed: byModule.filter((m) => m.status === 'FAILED').length,
      inProgress: byModule.filter((m) => m.status === 'IN_PROGRESS').length,
    },
    modules: byModule,
  })
})

dashboardRouter.get('/trainer', requireRoles(Role.TRAINER, Role.ADMIN), async (req: AuthedRequest, res) => {
  const where = req.user!.role === Role.ADMIN ? {} : { creatorId: req.user!.id }
  const modules = await prisma.trainingModule.findMany({
    where,
    include: {
      _count: { select: { questions: true, materials: true, enrollments: true } },
      enrollments: {
        include: {
          user: { select: { id: true, name: true, workId: true, department: true } },
        },
      },
      attempts: {
        where: { submittedAt: { not: null } },
        include: {
          user: { select: { id: true, name: true, workId: true, department: true } },
        },
        orderBy: { submittedAt: 'desc' },
      },
    },
    orderBy: { updatedAt: 'desc' },
  })

  const rows = modules.map((m) => {
    const submitted = m.attempts
    const passed = submitted.filter((a) => a.status === AttemptStatus.PASSED)
    const uniqueLearners = new Set(submitted.map((a) => a.userId))
    const uniquePassed = new Set(passed.map((a) => a.userId))
    const avgPercent =
      submitted.length === 0
        ? 0
        : Math.round(
            (submitted.reduce((s, a) => s + a.percent, 0) / submitted.length) * 100,
          ) / 100

    return {
      id: m.id,
      title: m.title,
      status: m.status,
      passMark: m.passMark,
      questionCount: m._count.questions,
      materialCount: m._count.materials,
      enrollmentCount: m._count.enrollments,
      learnersAttempted: uniqueLearners.size,
      learnersPassed: uniquePassed.size,
      passRate:
        uniqueLearners.size === 0
          ? 0
          : Math.round((uniquePassed.size / uniqueLearners.size) * 10000) / 100,
      avgPercent,
      recentAttempts: submitted.slice(0, 10).map((a) => ({
        id: a.id,
        user: a.user,
        percent: a.percent,
        status: a.status,
        submittedAt: a.submittedAt,
      })),
      enrollments: m.enrollments.map((e) => ({
        user: e.user,
        materialDone: e.materialDone,
        materialDoneAt: e.materialDoneAt,
      })),
    }
  })

  res.json({
    summary: {
      modules: rows.length,
      published: rows.filter((r) => r.status === 'PUBLISHED').length,
      totalEnrollments: rows.reduce((s, r) => s + r.enrollmentCount, 0),
      avgPassRate:
        rows.length === 0
          ? 0
          : Math.round((rows.reduce((s, r) => s + r.passRate, 0) / rows.length) * 100) / 100,
    },
    modules: rows,
  })
})

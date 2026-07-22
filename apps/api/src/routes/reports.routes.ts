import { Router } from 'express'
import { Role } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireAuth, requireRoles, type AuthedRequest } from '../middleware/auth.js'

export const reportsRouter = Router()

reportsRouter.use(requireAuth, requireRoles(Role.TRAINER, Role.ADMIN))

function csvEscape(value: unknown) {
  const s = String(value ?? '')
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

reportsRouter.get('/progress.csv', async (req: AuthedRequest, res) => {
  const where = req.user!.role === Role.ADMIN ? {} : { creatorId: req.user!.id }
  const modules = await prisma.trainingModule.findMany({
    where,
    include: {
      enrollments: {
        include: {
          user: { select: { name: true, workId: true, department: true } },
        },
      },
      attempts: {
        where: { submittedAt: { not: null } },
        orderBy: { submittedAt: 'desc' },
      },
    },
    orderBy: { title: 'asc' },
  })

  const header = [
    'moduleTitle',
    'moduleStatus',
    'learnerName',
    'workId',
    'department',
    'materialDone',
    'attemptCount',
    'bestPercent',
    'bestStatus',
    'latestPercent',
    'latestStatus',
    'latestSubmittedAt',
  ]

  const lines = [header.join(',')]
  for (const m of modules) {
    for (const e of m.enrollments) {
      const userAttempts = m.attempts.filter((a) => a.userId === e.userId)
      const best = userAttempts.reduce<(typeof userAttempts)[number] | null>((acc, cur) => {
        if (!acc || cur.percent > acc.percent) return cur
        return acc
      }, null)
      const latest = userAttempts[0] ?? null
      lines.push(
        [
          m.title,
          m.status,
          e.user.name,
          e.user.workId,
          e.user.department,
          e.materialDone ? 'yes' : 'no',
          userAttempts.length,
          best?.percent ?? '',
          best?.status ?? '',
          latest?.percent ?? '',
          latest?.status ?? '',
          latest?.submittedAt?.toISOString() ?? '',
        ]
          .map(csvEscape)
          .join(','),
      )
    }
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="training-progress.csv"')
  res.send(lines.join('\n'))
})

reportsRouter.get('/attempts.csv', async (req: AuthedRequest, res) => {
  const where = req.user!.role === Role.ADMIN ? {} : { creatorId: req.user!.id }
  const modules = await prisma.trainingModule.findMany({
    where,
    select: { id: true, title: true },
  })
  const moduleIds = modules.map((m) => m.id)
  const titleById = new Map(modules.map((m) => [m.id, m.title]))

  const attempts = await prisma.quizAttempt.findMany({
    where: { moduleId: { in: moduleIds }, submittedAt: { not: null } },
    include: {
      user: { select: { name: true, workId: true, department: true } },
    },
    orderBy: { submittedAt: 'desc' },
  })

  const header = [
    'moduleTitle',
    'learnerName',
    'workId',
    'department',
    'percent',
    'status',
    'score',
    'maxScore',
    'submittedAt',
  ]
  const lines = [header.join(',')]
  for (const a of attempts) {
    lines.push(
      [
        titleById.get(a.moduleId) ?? '',
        a.user.name,
        a.user.workId,
        a.user.department,
        a.percent,
        a.status,
        a.score,
        a.maxScore,
        a.submittedAt?.toISOString() ?? '',
      ]
        .map(csvEscape)
        .join(','),
    )
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="quiz-attempts.csv"')
  res.send(lines.join('\n'))
})

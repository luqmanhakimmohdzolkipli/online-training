import { param } from '../lib/params.js'
import { Router } from 'express'
import { AttemptStatus, ModuleStatus } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { requireAuth, type AuthedRequest } from '../middleware/auth.js'
import { gradeAnswer, publicQuestion } from '../services/quiz.service.js'

export const quizRouter = Router()

quizRouter.use(requireAuth)

quizRouter.get('/:moduleId/start', async (req: AuthedRequest, res) => {
  const module = await prisma.trainingModule.findUnique({
    where: { id: param(req.params.moduleId) },
    include: { questions: { orderBy: { sortOrder: 'asc' } } },
  })
  if (!module || module.status !== ModuleStatus.PUBLISHED) {
    res.status(404).json({ error: 'Module not found' })
    return
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_moduleId: { userId: req.user!.id, moduleId: module.id } },
  })
  if (!enrollment?.materialDone) {
    res.status(400).json({ error: 'Complete the training material before the quiz' })
    return
  }

  const attemptCount = await prisma.quizAttempt.count({
    where: { userId: req.user!.id, moduleId: module.id, submittedAt: { not: null } },
  })
  if (attemptCount >= module.maxAttempts) {
    res.status(400).json({ error: `Max attempts (${module.maxAttempts}) reached` })
    return
  }

  const passed = await prisma.quizAttempt.findFirst({
    where: { userId: req.user!.id, moduleId: module.id, status: AttemptStatus.PASSED },
  })
  if (passed) {
    res.status(400).json({ error: 'Already passed this module' })
    return
  }

  const openAttempt = await prisma.quizAttempt.findFirst({
    where: {
      userId: req.user!.id,
      moduleId: module.id,
      submittedAt: null,
      status: AttemptStatus.IN_PROGRESS,
    },
    orderBy: { startedAt: 'desc' },
  })

  const byId = new Map(module.questions.map((q) => [q.id, q]))

  if (openAttempt) {
    let order: string[] = []
    try {
      const stored = JSON.parse(openAttempt.answersJson) as { questionOrder?: string[] }
      order = stored.questionOrder ?? []
    } catch {
      order = []
    }
    const ordered = order.map((id) => byId.get(id)).filter(Boolean) as typeof module.questions
    const questions = (ordered.length ? ordered : module.questions).map((q) =>
      publicQuestion(q, { shuffleOptions: false }),
    )
    res.json({
      attemptId: openAttempt.id,
      passMark: module.passMark,
      maxAttempts: module.maxAttempts,
      attemptNumber: attemptCount + 1,
      resumed: true,
      questions,
    })
    return
  }

  // Shuffle question order for each new attempt
  const shuffled = [...module.questions].sort(() => Math.random() - 0.5)

  const attempt = await prisma.quizAttempt.create({
    data: {
      userId: req.user!.id,
      moduleId: module.id,
      maxScore: module.questions.reduce((sum, q) => sum + q.points, 0),
      answersJson: JSON.stringify({ questionOrder: shuffled.map((q) => q.id) }),
    },
  })

  res.json({
    attemptId: attempt.id,
    passMark: module.passMark,
    maxAttempts: module.maxAttempts,
    attemptNumber: attemptCount + 1,
    resumed: false,
    questions: shuffled.map((q) => publicQuestion(q, { shuffleOptions: true })),
  })
})

quizRouter.post('/:moduleId/submit', async (req: AuthedRequest, res) => {
  const { attemptId, answers } = req.body as {
    attemptId?: string
    answers?: Record<string, unknown>
  }
  if (!attemptId || !answers || typeof answers !== 'object') {
    res.status(400).json({ error: 'attemptId and answers required' })
    return
  }

  const attempt = await prisma.quizAttempt.findUnique({ where: { id: attemptId } })
  if (!attempt || attempt.userId !== req.user!.id || attempt.moduleId !== param(req.params.moduleId)) {
    res.status(404).json({ error: 'Attempt not found' })
    return
  }
  if (attempt.submittedAt) {
    res.status(400).json({ error: 'Attempt already submitted' })
    return
  }

  const module = await prisma.trainingModule.findUnique({
    where: { id: param(req.params.moduleId) },
    include: { questions: true },
  })
  if (!module) {
    res.status(404).json({ error: 'Module not found' })
    return
  }

  let score = 0
  const maxScore = module.questions.reduce((sum, q) => sum + q.points, 0)
  const breakdown = module.questions.map((q) => {
    const submitted = answers[q.id]
    const result = gradeAnswer(q, submitted as never)
    score += result.pointsEarned
    return {
      questionId: q.id,
      correct: result.correct,
      pointsEarned: result.pointsEarned,
      points: q.points,
      explanation: q.explanation,
      prompt: q.prompt,
      type: q.type,
      submitted: submitted ?? null,
    }
  })

  const percent = maxScore === 0 ? 0 : Math.round((score / maxScore) * 10000) / 100
  const status = percent >= module.passMark ? AttemptStatus.PASSED : AttemptStatus.FAILED

  const updated = await prisma.quizAttempt.update({
    where: { id: attempt.id },
    data: {
      score,
      maxScore,
      percent,
      status,
      submittedAt: new Date(),
      answersJson: JSON.stringify({ answers, breakdown }),
    },
  })

  res.json({
    attempt: updated,
    passed: status === AttemptStatus.PASSED,
    passMark: module.passMark,
    breakdown,
  })
})

quizRouter.get('/:moduleId/history', async (req: AuthedRequest, res) => {
  const attempts = await prisma.quizAttempt.findMany({
    where: {
      userId: req.user!.id,
      moduleId: param(req.params.moduleId),
      submittedAt: { not: null },
    },
    orderBy: { submittedAt: 'desc' },
    select: {
      id: true,
      status: true,
      score: true,
      maxScore: true,
      percent: true,
      startedAt: true,
      submittedAt: true,
    },
  })
  res.json(attempts)
})

quizRouter.get('/:moduleId/attempts/:attemptId', async (req: AuthedRequest, res) => {
  const moduleId = param(req.params.moduleId)
  const attemptId = param(req.params.attemptId)

  const attempt = await prisma.quizAttempt.findUnique({ where: { id: attemptId } })
  if (!attempt || attempt.moduleId !== moduleId || !attempt.submittedAt) {
    res.status(404).json({ error: 'Attempt not found' })
    return
  }

  const module = await prisma.trainingModule.findUnique({
    where: { id: moduleId },
    select: { id: true, title: true, passMark: true, maxAttempts: true, creatorId: true },
  })
  if (!module) {
    res.status(404).json({ error: 'Module not found' })
    return
  }

  const isOwner = attempt.userId === req.user!.id
  const isStaff =
    req.user!.role === 'ADMIN' ||
    (req.user!.role === 'TRAINER' && module.creatorId === req.user!.id)
  if (!isOwner && !isStaff) {
    res.status(403).json({ error: 'Forbidden' })
    return
  }

  let stored: { answers?: Record<string, unknown>; breakdown?: unknown[] } = {}
  try {
    stored = JSON.parse(attempt.answersJson) as typeof stored
  } catch {
    stored = {}
  }

  const breakdown = Array.isArray(stored.breakdown) ? stored.breakdown : []

  res.json({
    attempt: {
      id: attempt.id,
      status: attempt.status,
      score: attempt.score,
      maxScore: attempt.maxScore,
      percent: attempt.percent,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
    },
    module,
    passed: attempt.status === 'PASSED',
    passMark: module.passMark,
    breakdown,
  })
})

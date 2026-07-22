import type { Question, QuestionType } from '@prisma/client'

type AnswerValue = string | string[] | boolean | Record<string, string>

function parseJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function normalizeText(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function arraysEqualAsSets(a: string[], b: string[]) {
  if (a.length !== b.length) return false
  const set = new Set(a.map(normalizeText))
  return b.every((item) => set.has(normalizeText(item)))
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function gradeAnswer(
  question: Question,
  submitted: AnswerValue | undefined,
): { correct: boolean; pointsEarned: number } {
  const points = question.points
  const expected = parseJson<AnswerValue>(question.answerJson, '')

  if (submitted === undefined || submitted === null) {
    return { correct: false, pointsEarned: 0 }
  }

  let correct = false

  switch (question.type as QuestionType) {
    case 'SINGLE_CHOICE':
    case 'TRUE_FALSE':
    case 'SCENARIO':
      correct = normalizeText(String(submitted)) === normalizeText(String(expected))
      break
    case 'SHORT_ANSWER': {
      const accepted = Array.isArray(expected)
        ? (expected as string[])
        : [String(expected)]
      const sub = normalizeText(String(submitted))
      correct = accepted.some((a) => normalizeText(String(a)) === sub)
      break
    }
    case 'MULTI_CHOICE':
    case 'ORDERING':
      correct =
        Array.isArray(submitted) &&
        Array.isArray(expected) &&
        (question.type === 'ORDERING'
          ? submitted.map(normalizeText).join('|') === (expected as string[]).map(normalizeText).join('|')
          : arraysEqualAsSets(submitted as string[], expected as string[]))
      break
    case 'MATCHING': {
      const exp = expected as Record<string, string>
      const sub = submitted as Record<string, string>
      const keys = Object.keys(exp)
      correct =
        keys.length > 0 &&
        keys.every((k) => normalizeText(String(sub?.[k] ?? '')) === normalizeText(String(exp[k])))
      break
    }
    default:
      correct = false
  }

  return { correct, pointsEarned: correct ? points : 0 }
}

export function publicQuestion(question: Question, opts?: { shuffleOptions?: boolean }) {
  const shuffleOptions = opts?.shuffleOptions !== false
  let options = parseJson<unknown>(question.optionsJson, [] as unknown[])

  if (shuffleOptions && Array.isArray(options)) {
    if (question.type === 'MATCHING') {
      options = shuffleArray(options).map((row) => {
        if (!row || typeof row !== 'object') return row
        const r = row as { left?: string; rights?: string[] }
        return {
          ...r,
          rights: Array.isArray(r.rights) ? shuffleArray(r.rights) : r.rights,
        }
      })
    } else if (question.type !== 'TRUE_FALSE') {
      options = shuffleArray(options)
    }
  }

  return {
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    options,
    points: question.points,
    sortOrder: question.sortOrder,
  }
}

export type Role = 'EMPLOYEE' | 'TRAINER' | 'ADMIN'

export type User = {
  id: string
  name: string
  workId: string
  ic: string
  department: string
  role: Role
}

export type Material = {
  id: string
  fileName: string
  mimeType: string
  filePath: string
  fileSize: number
}

export type QuestionType =
  | 'SINGLE_CHOICE'
  | 'MULTI_CHOICE'
  | 'TRUE_FALSE'
  | 'SHORT_ANSWER'
  | 'MATCHING'
  | 'ORDERING'
  | 'SCENARIO'

export type Question = {
  id: string
  type: QuestionType
  prompt: string
  options: unknown
  answer?: unknown
  points: number
  explanation?: string
  sortOrder: number
}

export type TrainingModule = {
  id: string
  title: string
  description: string
  status: 'DRAFT' | 'PUBLISHED'
  passMark: number
  maxAttempts: number
  materials?: Material[]
  questions?: Question[]
  questionCount?: number
  enrollment?: { materialDone: boolean } | null
  attemptCount?: number
  bestAttempt?: { percent: number; status: string } | null
  creator?: { id: string; name: string }
  _count?: { questions: number; enrollments: number }
}

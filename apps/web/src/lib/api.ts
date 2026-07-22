const TOKEN_KEY = 'ot_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

function formatApiErrorMessage(body: unknown): string {
  if (!body || typeof body !== 'object' || !('error' in body)) return 'Request failed'
  const err = (body as { error: unknown }).error
  if (typeof err === 'string') return err
  if (err && typeof err === 'object') {
    const fe = (err as { fieldErrors?: Record<string, string[]>; formErrors?: string[] }).fieldErrors
    const formErrors = (err as { formErrors?: string[] }).formErrors
    const parts: string[] = []
    if (Array.isArray(formErrors)) parts.push(...formErrors)
    if (fe) {
      for (const [field, msgs] of Object.entries(fe)) {
        if (Array.isArray(msgs)) parts.push(...msgs.map((m) => `${field}: ${m}`))
      }
    }
    if (parts.length) return parts.join('; ')
    try {
      return JSON.stringify(err)
    } catch {
      return 'Validation failed'
    }
  }
  return 'Request failed'
}

export class ApiError extends Error {
  status: number
  body: unknown
  constructor(status: number, body: unknown) {
    super(formatApiErrorMessage(body))
    this.status = status
    this.body = body
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(path, { ...options, headers })
  if (res.status === 204) return undefined as T

  const text = await res.text()
  const body = text ? JSON.parse(text) : null
  if (!res.ok) throw new ApiError(res.status, body)
  return body as T
}

export type FileAccess =
  | { kind: 'blob'; blob: Blob }
  | { kind: 'url'; url: string }

/** Local streams bytes; R2 returns short-lived signed URL (JSON). */
export async function fetchFileAccess(filename: string): Promise<FileAccess> {
  const token = getToken()
  const res = await fetch(`/api/files/${encodeURIComponent(filename)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new Error('Failed to load file')

  const contentType = res.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    const data = (await res.json()) as { url?: string }
    if (!data.url) throw new Error('Signed URL missing')
    return { kind: 'url', url: data.url }
  }
  return { kind: 'blob', blob: await res.blob() }
}

export type HealthInfo = {
  ok: boolean
  service: string
  storage: 'local' | 'r2'
  compress?: 'off' | 'screen' | 'lossless'
}

export async function fetchHealth(): Promise<HealthInfo> {
  return api('/api/health')
}

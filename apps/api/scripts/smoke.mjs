/**
 * API smoke checks for audit fixes. Run: pnpm smoke
 * Requires API on PORT (default 3001).
 */
const API = process.env.API_URL ?? 'http://localhost:3001'

async function call(method, path, token, body, origin) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(origin ? { Origin: origin } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  return { status: res.status, data, headers: res.headers }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

async function main() {
  const health = await call('GET', '/api/health')
  assert(health.status === 200, `health ${health.status}`)
  assert(health.headers.get('x-content-type-options') === 'nosniff', 'helmet nosniff')
  assert(health.headers.get('ratelimit-limit'), 'rate limit headers')

  const localCors = await call('GET', '/api/health', null, undefined, 'http://localhost:5173')
  assert(localCors.headers.get('access-control-allow-origin') === 'http://localhost:5173', 'CORS localhost')

  const evilCors = await call('GET', '/api/health', null, undefined, 'https://evil.example')
  assert(!evilCors.headers.get('access-control-allow-origin'), 'CORS blocks evil origin')

  const n = Date.now() % 1000000
  const ic = String(900000000000 + (n % 100000000)).padStart(12, '9').slice(0, 12)
  const reg = await call('POST', '/api/auth/register', null, {
    name: 'Smoke User',
    workId: `SM${n}`,
    ic,
    department: 'QA',
    password: 'Password123!',
    role: 'EMPLOYEE',
  })
  assert(reg.status === 201, `register ${reg.status} ${JSON.stringify(reg.data)}`)
  const token = reg.data.token

  const mods = await call('GET', '/api/modules', token)
  assert(mods.status === 200 && mods.data.length > 0, 'modules list')
  const mid = mods.data[0].id

  await call('POST', `/api/modules/${mid}/enroll`, token, {})
  await call('POST', `/api/modules/${mid}/complete-material`, token, {})

  const start1 = await call('GET', `/api/quiz/${mid}/start`, token)
  assert(start1.status === 200, `start1 ${start1.status} ${JSON.stringify(start1.data)}`)
  const start2 = await call('GET', `/api/quiz/${mid}/start`, token)
  assert(start2.status === 200, `start2 ${start2.status}`)
  assert(start1.data.attemptId === start2.data.attemptId, 'resume same attempt')
  assert(start2.data.resumed === true, 'second start resumed')

  console.log('SMOKE_OK')
}

main().catch((e) => {
  console.error('SMOKE_FAIL', e.message)
  process.exit(1)
})

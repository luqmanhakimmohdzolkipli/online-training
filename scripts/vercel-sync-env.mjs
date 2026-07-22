#!/usr/bin/env node
/**
 * Push apps/api/.env keys to Vercel Production (no values printed).
 * Usage: node scripts/vercel-sync-env.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envPath = path.join(root, 'apps/api/.env')

function parseEnv(text) {
  const out = {}
  for (const line of text.split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 0) continue
    const key = t.slice(0, i).trim()
    let val = t.slice(i + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    out[key] = val
  }
  return out
}

const env = parseEnv(fs.readFileSync(envPath, 'utf8'))

const requiredAlways = ['DATABASE_URL', 'JWT_SECRET']
const optional = ['FILE_COMPRESS_MODE', 'MAX_FILE_MB', 'ALLOWED_ORIGINS']
const r2Keys = ['R2_ENDPOINT', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET']

for (const k of requiredAlways) {
  if (!env[k] || env[k].startsWith('file:')) {
    console.error(`Missing or invalid ${k} in apps/api/.env`)
    process.exit(1)
  }
}

const storage = (env.STORAGE_DRIVER || 'local').toLowerCase()
const toPush = {
  DATABASE_URL: env.DATABASE_URL,
  JWT_SECRET: env.JWT_SECRET,
  STORAGE_DRIVER: storage,
  FILE_COMPRESS_MODE: env.FILE_COMPRESS_MODE || 'screen',
}

if (env.MAX_FILE_MB) toPush.MAX_FILE_MB = env.MAX_FILE_MB
if (env.ALLOWED_ORIGINS) toPush.ALLOWED_ORIGINS = env.ALLOWED_ORIGINS

if (storage === 'r2') {
  for (const k of r2Keys) {
    if (!env[k]) {
      console.error(`STORAGE_DRIVER=r2 but missing ${k} in apps/api/.env`)
      process.exit(1)
    }
    toPush[k] = env[k]
  }
}

function upsert(name, value) {
  // Remove existing production value if present (ignore errors)
  spawnSync('pnpm', ['dlx', 'vercel', 'env', 'rm', name, 'production', '-y'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  const r = spawnSync('pnpm', ['dlx', 'vercel', 'env', 'add', name, 'production'], {
    cwd: root,
    input: value,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  if (r.status !== 0) {
    console.error(`Failed to set ${name}:`, (r.stderr || r.stdout || '').slice(0, 400))
    process.exit(1)
  }
  console.log(`OK ${name}`)
}

console.log(`Syncing ${Object.keys(toPush).length} vars (STORAGE_DRIVER=${storage})…`)
for (const [k, v] of Object.entries(toPush)) {
  upsert(k, v)
}
console.log('Done. Redeploy for env to apply: pnpm dlx vercel --prod')

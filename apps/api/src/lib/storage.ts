import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

export type StorageDriver = 'local' | 'r2'

export type StoredObject = {
  key: string
  size: number
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) {
    throw new Error(`Missing required env ${name} for STORAGE_DRIVER=r2`)
  }
  return value
}

export function getStorageDriver(): StorageDriver {
  const raw = (process.env.STORAGE_DRIVER ?? 'local').trim().toLowerCase()
  if (raw === 'local' || raw === 'r2') return raw
  throw new Error(`STORAGE_DRIVER must be "local" or "r2" (got "${raw}")`)
}

function uploadDir(): string {
  const dir = process.env.UPLOAD_DIR?.trim()
    ? path.resolve(process.env.UPLOAD_DIR.trim())
    : process.env.VERCEL
      ? path.join(os.tmpdir(), 'ot-uploads')
      : path.resolve('./uploads')
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

function r2Client(): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: requireEnv('R2_ENDPOINT'),
    credentials: {
      accessKeyId: requireEnv('R2_ACCESS_KEY_ID'),
      secretAccessKey: requireEnv('R2_SECRET_ACCESS_KEY'),
    },
  })
}

function r2Bucket(): string {
  return requireEnv('R2_BUCKET')
}

export function makeObjectKey(originalName: string): string {
  const safe = originalName.replace(/[^a-zA-Z0-9._-]/g, '_')
  return `${Date.now()}-${safe}`
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<StoredObject> {
  if (getStorageDriver() === 'local') {
    const full = path.join(uploadDir(), key)
    fs.writeFileSync(full, body)
    return { key, size: body.length }
  }

  await r2Client().send(
    new PutObjectCommand({
      Bucket: r2Bucket(),
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  )
  return { key, size: body.length }
}

export async function deleteObject(key: string): Promise<void> {
  if (getStorageDriver() === 'local') {
    const full = path.join(uploadDir(), key)
    if (fs.existsSync(full)) fs.unlinkSync(full)
    return
  }

  await r2Client().send(
    new DeleteObjectCommand({
      Bucket: r2Bucket(),
      Key: key,
    }),
  )
}

export async function objectExists(key: string): Promise<boolean> {
  if (getStorageDriver() === 'local') {
    return fs.existsSync(path.join(uploadDir(), key))
  }

  try {
    await r2Client().send(
      new HeadObjectCommand({
        Bucket: r2Bucket(),
        Key: key,
      }),
    )
    return true
  } catch {
    return false
  }
}

export async function readObjectHead(key: string, bytes = 8): Promise<Buffer> {
  if (getStorageDriver() === 'local') {
    const full = path.join(uploadDir(), key)
    const fd = fs.openSync(full, 'r')
    const buf = Buffer.alloc(bytes)
    try {
      fs.readSync(fd, buf, 0, bytes, 0)
    } finally {
      fs.closeSync(fd)
    }
    return buf
  }

  const out = await r2Client().send(
    new GetObjectCommand({
      Bucket: r2Bucket(),
      Key: key,
      Range: `bytes=0-${bytes - 1}`,
    }),
  )
  const raw = await out.Body?.transformToByteArray()
  if (!raw) throw new Error('Empty object body')
  return Buffer.from(raw)
}

export async function getObjectBuffer(key: string): Promise<Buffer> {
  if (getStorageDriver() === 'local') {
    return fs.readFileSync(path.join(uploadDir(), key))
  }

  const out = await r2Client().send(
    new GetObjectCommand({
      Bucket: r2Bucket(),
      Key: key,
    }),
  )
  const raw = await out.Body?.transformToByteArray()
  if (!raw) throw new Error('Empty object body')
  return Buffer.from(raw)
}

export function createLocalReadStream(key: string): fs.ReadStream {
  return fs.createReadStream(path.join(uploadDir(), key))
}

export async function createUploadUrl(key: string, contentType: string, expiresIn = 600) {
  if (getStorageDriver() !== 'r2') {
    throw new Error('Presigned upload only available when STORAGE_DRIVER=r2')
  }

  const command = new PutObjectCommand({
    Bucket: r2Bucket(),
    Key: key,
    ContentType: contentType,
  })
  const uploadUrl = await getSignedUrl(r2Client(), command, { expiresIn })
  return { uploadUrl, headers: { 'Content-Type': contentType } as Record<string, string> }
}

export async function createDownloadUrl(key: string, fileName: string, expiresIn = 120) {
  if (getStorageDriver() !== 'r2') {
    throw new Error('Presigned download only available when STORAGE_DRIVER=r2')
  }

  const command = new GetObjectCommand({
    Bucket: r2Bucket(),
    Key: key,
    ResponseContentDisposition: `inline; filename="${fileName.replace(/"/g, '')}"`,
  })
  return getSignedUrl(r2Client(), command, { expiresIn })
}

/** Fail fast at boot when R2 is selected but incomplete. */
export function assertStorageConfig(): void {
  const driver = getStorageDriver()
  if (driver === 'local') {
    uploadDir()
    return
  }
  requireEnv('R2_ENDPOINT')
  requireEnv('R2_ACCESS_KEY_ID')
  requireEnv('R2_SECRET_ACCESS_KEY')
  requireEnv('R2_BUCKET')
}

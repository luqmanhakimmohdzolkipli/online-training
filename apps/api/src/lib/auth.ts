import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import type { Role } from '@prisma/client'

const rawSecret = process.env.JWT_SECRET

if (!rawSecret || rawSecret.length < 16) {
  throw new Error('JWT_SECRET env var required (min 16 characters). Copy apps/api/.env.example')
}

const JWT_SECRET: string = rawSecret

export type JwtPayload = {
  sub: string
  role: Role
  workId: string
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash)
}

/** No exp claim — session lasts until client clears token (logout). */
export function signToken(payload: JwtPayload) {
  return jwt.sign(payload, JWT_SECRET)
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload
}

/** Malaysia NRIC: 12 digits, optional dashes */
export function isValidMalaysianIc(ic: string): boolean {
  const digits = ic.replace(/-/g, '')
  return /^\d{12}$/.test(digits)
}

export function normalizeIc(ic: string): string {
  return ic.replace(/-/g, '')
}

import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { getConfig } from './config.js'
import { createUser, getUserByEmail } from './db.js'

const OTP_STORE = new Map<string, { hash: string; expires: number }>()

function hashOtp(code: string): string {
  return createHash('sha256').update(code).digest('hex')
}

export function generateOtp(email: string): string {
  const code = randomBytes(3).toString('hex').toUpperCase().slice(0, 6)
  const ttl = getConfig().auth.otpTtlSeconds * 1000
  OTP_STORE.set(email.toLowerCase(), {
    hash: hashOtp(code),
    expires: Date.now() + ttl,
  })
  return code
}

export function verifyOtp(email: string, code: string): boolean {
  const record = OTP_STORE.get(email.toLowerCase())
  if (!record) return false
  OTP_STORE.delete(email.toLowerCase()) // single use
  if (Date.now() > record.expires) return false
  const a = Buffer.from(record.hash)
  const b = Buffer.from(hashOtp(code.toUpperCase()))
  return a.length === b.length && timingSafeEqual(a, b)
}

export function getOrCreateUser(email: string) {
  const normalized = email.toLowerCase().trim()
  return getUserByEmail(normalized) ?? createUser(normalized)
}

function sign(payload: string): string {
  return createHash('sha256')
    .update(payload + getConfig().auth.sessionSecret)
    .digest('hex')
}

export function createSessionToken(userId: string): string {
  const body = `${userId}.${Date.now()}`
  return `${body}.${sign(body)}`
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [userId, , sig] = parts
  const expected = sign(`${userId}.${parts[1]!}`)
  const a = Buffer.from(expected)
  const b = Buffer.from(sig!)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  return userId!
}

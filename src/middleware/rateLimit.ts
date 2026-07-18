import type { MiddlewareHandler } from 'hono'
import { getConfig } from '../config.js'

interface Bucket {
  count: number
  resetAt: number
}

const ipBuckets = new Map<string, Bucket>()
const userBuckets = new Map<string, Bucket>()

function take(buckets: Map<string, Bucket>, key: string, max: number, windowMs: number): boolean {
  const now = Date.now()
  const bucket = buckets.get(key)
  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (bucket.count >= max) return false
  bucket.count += 1
  return true
}

export function rateLimit(): MiddlewareHandler {
  const { windowMs, maxPerIp, maxPerUser } = getConfig().rateLimit
  return async (c, next) => {
    const ip = c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
    if (!take(ipBuckets, ip, maxPerIp, windowMs)) {
      return c.json({ error: 'Too many requests. Try again later.' }, 429)
    }
    const userId = c.get('userId') as string | undefined
    if (userId && !take(userBuckets, userId, maxPerUser, windowMs)) {
      return c.json({ error: 'Too many requests for this account.' }, 429)
    }
    await next()
  }
}

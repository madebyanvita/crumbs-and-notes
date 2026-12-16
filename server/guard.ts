import { createHash, timingSafeEqual } from 'node:crypto'
import { isDeployed, limits } from './config.js'

/**
 * Who may use the AI features, and how often.
 *
 * Counters live in Upstash Redis (the Vercel Marketplace "Upstash for Redis"
 * integration sets KV_REST_API_URL / KV_REST_API_TOKEN). Serverless functions
 * forget their memory between requests, so on Vercel the guard refuses to run
 * without that store ("fail closed"). On localhost it falls back to an
 * in-memory counter so development needs no extra setup.
 */

export type GuardResult = { ok: true } | { ok: false; status: number; code: 'passcode_required' | 'passcode_wrong' | 'rate_limited' | 'not_configured'; message: string; retryAfterSeconds?: number }

type Counter = (key: string, windowSeconds: number) => Promise<number>

function redisConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
  return url && token ? { url: url.replace(/\/$/, ''), token } : null
}

/** INCR + set expiry on first use, in one atomic round trip. */
function redisCounter(config: { url: string; token: string }): Counter {
  return async (key, windowSeconds) => {
    const response = await fetch(`${config.url}/multi-exec`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['INCR', key],
        ['EXPIRE', key, String(windowSeconds), 'NX'],
      ]),
      signal: AbortSignal.timeout(4000),
    })
    if (!response.ok) throw new Error(`Rate-limit store answered ${response.status}`)
    const results = (await response.json()) as Array<{ result?: unknown; error?: string }>
    const count = Number(results[0]?.result)
    if (!Number.isFinite(count)) throw new Error('Rate-limit store gave an unexpected answer')
    return count
  }
}

const memory = new Map<string, { count: number; resetAt: number }>()
const memoryCounter: Counter = async (key, windowSeconds) => {
  const now = Date.now()
  const entry = memory.get(key)
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowSeconds * 1000 })
    return 1
  }
  entry.count += 1
  return entry.count
}

function counter(): Counter | null {
  const config = redisConfig()
  if (config) return redisCounter(config)
  return isDeployed() ? null : memoryCounter
}

/** Visitors are counted by a salted hash of their IP address; the address itself is never stored. */
export function visitorId(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const ip = forwarded || headers.get('x-real-ip') || 'local'
  const salt = process.env.AI_PASSCODE ?? 'crumbs-and-notes'
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 24)
}

function passcodeMatches(given: string, expected: string): boolean {
  const a = createHash('sha256').update(given).digest()
  const b = createHash('sha256').update(expected).digest()
  return timingSafeEqual(a, b)
}

function utcDay(): string {
  return new Date().toISOString().slice(0, 10)
}

const tooMany = (message: string, retryAfterSeconds: number): GuardResult => ({ ok: false, status: 429, code: 'rate_limited', message, retryAfterSeconds })

/**
 * Check the passcode and spend one unit of every quota. Call once per
 * extraction, before contacting the model.
 */
export async function guardExtraction(headers: Headers): Promise<GuardResult> {
  const expected = process.env.AI_PASSCODE?.trim()
  if (isDeployed() && !expected) {
    return { ok: false, status: 503, code: 'not_configured', message: 'Reading recipes from photos isn’t switched on for this site yet.' }
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return { ok: false, status: 503, code: 'not_configured', message: 'Reading recipes from photos isn’t set up yet (no API key on the server).' }
  }

  const count = counter()
  if (!count) {
    return { ok: false, status: 503, code: 'not_configured', message: 'Reading recipes from photos isn’t set up yet (no usage store on the server).' }
  }

  const id = visitorId(headers)
  const limit = limits()
  try {
    if (expected) {
      const given = headers.get('x-crumbs-passcode')?.trim() ?? ''
      if (!given) return { ok: false, status: 401, code: 'passcode_required', message: 'Enter the passcode to use AI features.' }
      if (!passcodeMatches(given, expected)) {
        const failures = await count(`crumbs:pass-fail:${id}`, 3600)
        if (failures > limit.passcodeFailuresPerHour) return tooMany('Too many wrong passcodes. Please try again in an hour.', 3600)
        return { ok: false, status: 401, code: 'passcode_wrong', message: 'That passcode isn’t right.' }
      }
    }

    const hour = Math.floor(Date.now() / 3_600_000)
    if ((await count(`crumbs:x:h:${id}:${hour}`, 3600)) > limit.perVisitorPerHour) {
      return tooMany(`You can read ${limit.perVisitorPerHour} photos an hour. Please try again a little later.`, 3600 - Math.floor((Date.now() / 1000) % 3600))
    }
    if ((await count(`crumbs:x:d:${id}:${utcDay()}`, 86_400)) > limit.perVisitorPerDay) {
      return tooMany(`You’ve reached today’s limit of ${limit.perVisitorPerDay} photos. It resets at midnight UTC.`, 86_400 - Math.floor((Date.now() / 1000) % 86_400))
    }
    if ((await count(`crumbs:x:global:${utcDay()}`, 86_400)) > limit.globalPerDay) {
      return tooMany('The diary has read all the photos it can today. Please try again tomorrow.', 86_400 - Math.floor((Date.now() / 1000) % 86_400))
    }
  } catch (error) {
    console.error('[extract-recipe] usage store failed', error)
    return { ok: false, status: 503, code: 'not_configured', message: 'The usage counter couldn’t be reached, so nothing was sent. Please try again shortly.' }
  }
  return { ok: true }
}

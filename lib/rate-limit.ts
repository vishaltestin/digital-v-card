import { prisma, type Db } from "@/lib/db"

export type RateLimitResult = {
  ok: boolean
  remaining: number
  retryAfterSeconds: number
}

/**
 * Fixed-window limiter persisted in `RateLimitBucket` so it works across
 * serverless instances. Uses an atomic upsert + conditional reset.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  db: Db = prisma
): Promise<RateLimitResult> {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + windowSeconds * 1000)
  const bucket = await db.$transaction(async (tx) => {
    const existing = await tx.rateLimitBucket.findUnique({ where: { key } })
    if (!existing || existing.expiresAt <= now) {
      return tx.rateLimitBucket.upsert({
        where: { key },
        create: { key, count: 1, windowStart: now, expiresAt },
        update: { count: 1, windowStart: now, expiresAt },
      })
    }
    return tx.rateLimitBucket.update({
      where: { key },
      data: { count: { increment: 1 } },
    })
  })
  const remaining = Math.max(0, limit - bucket.count)
  const retryAfterSeconds = Math.max(
    0,
    Math.ceil((bucket.expiresAt.getTime() - now.getTime()) / 1000)
  )
  return { ok: bucket.count <= limit, remaining, retryAfterSeconds }
}

/** Opportunistic cleanup of expired buckets. */
export async function pruneRateLimits(db: Db = prisma) {
  await db.rateLimitBucket.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  })
}

export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")
  if (forwarded) return forwarded.split(",")[0].trim()
  return headers.get("x-real-ip") ?? "unknown"
}

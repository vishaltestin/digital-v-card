import type { Role } from "@/lib/rbac"

/** Authenticated, tenant-scoped caller. Every mutating service takes one. */
export type ActorContext = {
  userId: string
  companyId: string
  role: Role
  ip?: string | null
}

export class ServiceError extends Error {
  constructor(
    message: string,
    public readonly fieldErrors?: Record<string, string>
  ) {
    super(message)
    this.name = "ServiceError"
  }
}

export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  )
}

/** Deadlocks / write conflicts that are safe to retry (Prisma P2034, MySQL 1213, MariaDB 1020). */
export function isTransientTxError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false
  const code = (error as { code?: string }).code
  const message = String((error as { message?: string }).message ?? "")
  return (
    code === "P2034" ||
    /\b(1213|1020)\b|deadlock|try restarting transaction/i.test(message)
  )
}

/** Run `fn` with a short jittered retry on transient transaction conflicts. */
export async function withTxRetry<T>(
  fn: () => Promise<T>,
  attempts = 3
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn()
    } catch (error) {
      if (attempt >= attempts || !isTransientTxError(error)) throw error
      await new Promise((resolve) =>
        setTimeout(resolve, 15 * attempt + Math.random() * 25)
      )
    }
  }
}

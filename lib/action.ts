import { z } from "zod"

import { ForbiddenError } from "@/lib/rbac"
import { ServiceError } from "@/lib/services/context"

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }

/** Normalise thrown errors from services into a serialisable action result. */
export function toActionError(error: unknown): {
  ok: false
  error: string
  fieldErrors?: Record<string, string>
} {
  if (error instanceof ServiceError)
    return { ok: false, error: error.message, fieldErrors: error.fieldErrors }
  if (error instanceof ForbiddenError)
    return { ok: false, error: error.message }
  if (error instanceof z.ZodError) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of error.issues) {
      const key = issue.path.join(".")
      if (!fieldErrors[key]) fieldErrors[key] = issue.message
    }
    return {
      ok: false,
      error: "Please fix the highlighted fields",
      fieldErrors,
    }
  }
  // Let framework control-flow errors (redirect/notFound) propagate.
  if (error && typeof error === "object" && "digest" in error) throw error
  console.error(error)
  return { ok: false, error: "Something went wrong. Please try again." }
}

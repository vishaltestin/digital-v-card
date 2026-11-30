"use server"

import { cookies, headers } from "next/headers"

import { toActionError, type ActionResult } from "@/lib/action"
import { clientIp, rateLimit } from "@/lib/rate-limit"
import {
  createCompanyWithOnboarding,
  isSlugAvailable,
} from "@/lib/services/company"
import { ACTIVE_COMPANY_COOKIE, getCurrentUser } from "@/lib/session"

export async function checkSlugAction(slug: string): Promise<boolean> {
  const user = await getCurrentUser()
  if (!user) return false
  return isSlugAvailable(slug)
}

export async function completeOnboardingAction(
  raw: unknown
): Promise<ActionResult<{ companyId: string }>> {
  const user = await getCurrentUser()
  if (!user)
    return { ok: false, error: "Your session has expired. Sign in again." }
  try {
    const ip = clientIp(await headers())
    const limit = await rateLimit(`onboarding:${user.id}`, 10, 3600)
    if (!limit.ok)
      return {
        ok: false,
        error: "Too many workspaces created. Try again later.",
      }
    const company = await createCompanyWithOnboarding(user.id, raw, { ip })
    const store = await cookies()
    store.set(ACTIVE_COMPANY_COOKIE, company.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    })
    return { ok: true, data: { companyId: company.id } }
  } catch (error) {
    return toActionError(error)
  }
}

"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { signIn } from "@/auth"
import { toActionError, type ActionResult } from "@/lib/action"
import { acceptInvitation } from "@/lib/services/company"
import { ACTIVE_COMPANY_COOKIE, getCurrentUser } from "@/lib/session"

async function activate(companyId: string) {
  const store = await cookies()
  store.set(ACTIVE_COMPANY_COOKIE, companyId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
}

export async function joinAsCurrentUserAction(
  token: string
): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Sign in first" }
  let companyId: string
  try {
    const result = await acceptInvitation(token, { userId: user.id })
    companyId = result.companyId
  } catch (error) {
    return toActionError(error)
  }
  await activate(companyId)
  redirect("/dashboard")
}

export async function acceptWithNewAccountAction(
  token: string,
  values: { name: string; password: string }
): Promise<ActionResult> {
  let email: string
  try {
    const result = await acceptInvitation(token, { newAccount: values })
    email = result.email
    await activate(result.companyId)
  } catch (error) {
    return toActionError(error)
  }
  await signIn("credentials", {
    email,
    password: values.password,
    redirectTo: "/dashboard",
  })
  return { ok: true, data: undefined }
}

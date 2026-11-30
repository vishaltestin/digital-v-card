"use server"

import bcrypt from "bcryptjs"
import { AuthError } from "next-auth"
import { headers } from "next/headers"

import { signIn } from "@/auth"
import { toActionError, type ActionResult } from "@/lib/action"
import { writeAudit } from "@/lib/audit"
import { prisma } from "@/lib/db"
import { appUrl } from "@/lib/env"
import { escapeHtml, layoutEmail, sendMail } from "@/lib/mailer"
import { clientIp, rateLimit } from "@/lib/rate-limit"
import {
  requestPasswordReset,
  resetPassword,
} from "@/lib/services/password-reset"
import { signInSchema, signUpSchema } from "@/lib/validation/auth"

function safeNext(next: unknown, fallback: string) {
  return typeof next === "string" &&
    next.startsWith("/") &&
    !next.startsWith("//")
    ? next
    : fallback
}

export async function signInAction(
  raw: unknown,
  next?: string
): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(raw)
  if (!parsed.success)
    return { ok: false, error: "Enter your email and password" }
  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      remember: parsed.data.remember === false ? "false" : "true",
      redirectTo: safeNext(next, "/dashboard"),
    })
    return { ok: true, data: undefined }
  } catch (error) {
    if (error instanceof AuthError) {
      const code = (error as AuthError & { code?: string }).code
      return {
        ok: false,
        error:
          code === "rate_limited"
            ? "Too many attempts. Wait a few minutes and try again."
            : "Incorrect email or password",
      }
    }
    throw error
  }
}

export async function signUpAction(
  raw: unknown,
  next?: string
): Promise<ActionResult> {
  try {
    const input = signUpSchema.parse(raw)
    const email = input.email.toLowerCase()
    const ip = clientIp(await headers())
    const limit = await rateLimit(`signup:${ip}`, 10, 60 * 60)
    if (!limit.ok)
      return {
        ok: false,
        error: "Too many sign-ups from this network. Try again later.",
      }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return {
        ok: false,
        error: "An account with this email already exists",
        fieldErrors: { email: "Already registered — sign in instead" },
      }
    }
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email,
        passwordHash: await bcrypt.hash(input.password, 12),
      },
    })
    await writeAudit({
      actorId: user.id,
      action: "auth.signed_up",
      entityType: "User",
      entityId: user.id,
      ip,
    })
    await sendMail({
      to: email,
      subject: "Welcome to Digital Fueled",
      text: `Hi ${input.name},\n\nYour Digital Fueled account is ready. Finish setting up your company workspace: ${appUrl()}/onboarding\n`,
      html: layoutEmail(
        "Welcome to Digital Fueled",
        `<p style="font-size:14px;line-height:1.6">Hi ${escapeHtml(input.name)}, your account is ready. Finish setting up your company workspace to start issuing contact QR codes.</p>
<p><a href="${appUrl()}/onboarding" style="display:inline-block;background:#111;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-size:14px">Continue setup</a></p>`
      ),
    })
  } catch (error) {
    return toActionError(error)
  }
  await signIn("credentials", {
    email: (raw as { email: string }).email,
    password: (raw as { password: string }).password,
    redirectTo: safeNext(next, "/onboarding"),
  })
  return { ok: true, data: undefined }
}

export async function forgotPasswordAction(
  raw: unknown
): Promise<ActionResult> {
  try {
    const ip = clientIp(await headers())
    await requestPasswordReset(raw, { ip, baseUrl: appUrl() })
    return {
      ok: true,
      data: undefined,
      message:
        "If an account exists for that email, a reset link is on its way.",
    }
  } catch (error) {
    return toActionError(error)
  }
}

export async function resetPasswordAction(
  token: string,
  raw: unknown
): Promise<ActionResult<{ email: string }>> {
  try {
    const ip = clientIp(await headers())
    const result = await resetPassword(token, raw, { ip })
    return { ok: true, data: result }
  } catch (error) {
    return toActionError(error)
  }
}

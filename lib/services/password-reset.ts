import { createHash } from "node:crypto"

import bcrypt from "bcryptjs"

import { writeAudit } from "@/lib/audit"
import { prisma, type Db } from "@/lib/db"
import { escapeHtml, layoutEmail, sendMail } from "@/lib/mailer"
import { rateLimit } from "@/lib/rate-limit"
import { secureToken } from "@/lib/tokens"
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth"

import { ServiceError } from "./context"

export const RESET_TOKEN_TTL_MINUTES = 60

export function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex")
}

export type ResetRequestResult = {
  /** Always true for valid input so callers cannot probe which emails exist. */
  accepted: true
  /** Only returned to trusted callers (tests). Never sent to the browser. */
  token?: string
}

/**
 * Issue a one-time reset link. Responds identically whether or not the
 * email is registered; rate limited per IP and per address.
 */
export async function requestPasswordReset(
  raw: unknown,
  opts: { ip?: string | null; baseUrl: string },
  db: Db = prisma
): Promise<ResetRequestResult> {
  const { email: rawEmail } = forgotPasswordSchema.parse(raw)
  const email = rawEmail.toLowerCase()
  const ip = opts.ip ?? "unknown"

  const [byIp, byEmail] = await Promise.all([
    rateLimit(`pwreset:ip:${ip}`, 10, 60 * 60, db),
    rateLimit(`pwreset:email:${email}`, 3, 60 * 60, db),
  ])
  if (!byIp.ok)
    throw new ServiceError("Too many reset requests. Try again in an hour.")
  // Silently drop per-address floods: the response must not reveal anything.
  if (!byEmail.ok) return { accepted: true }

  const user = await db.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true },
  })
  if (!user) return { accepted: true }

  const token = secureToken()
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60_000)
  await db.$transaction([
    // Only the newest link works.
    db.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    }),
    db.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashResetToken(token), expiresAt },
    }),
  ])
  await writeAudit(
    {
      actorId: user.id,
      action: "auth.password_reset_requested",
      entityType: "User",
      entityId: user.id,
      ip,
    },
    db
  )

  const link = `${opts.baseUrl}/reset-password/${token}`
  await sendMail({
    to: user.email,
    subject: "Reset your Digital Fueled password",
    text: `Hi ${user.name},\n\nUse this link to choose a new password. It expires in ${RESET_TOKEN_TTL_MINUTES} minutes and works once:\n${link}\n\nIf you did not ask for this, you can ignore this email.\n`,
    html: layoutEmail(
      "Reset your password",
      `<p style="font-size:14px;line-height:1.6">Hi ${escapeHtml(user.name)}, use the button below to choose a new password. The link expires in ${RESET_TOKEN_TTL_MINUTES} minutes and works once.</p>
<p><a href="${link}" style="display:inline-block;background:#00339C;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-size:14px">Choose a new password</a></p>
<p style="font-size:12px;color:#64748b">If you did not ask for this, ignore this email. Your password stays the same.</p>`
    ),
  })
  return { accepted: true, token }
}

/** Returns the account email for a live token, or null if invalid/expired/used. */
export async function findResetToken(token: string, db: Db = prisma) {
  if (!token || token.length > 128) return null
  const row = await db.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
    select: {
      id: true,
      expiresAt: true,
      usedAt: true,
      user: { select: { id: true, email: true } },
    },
  })
  if (!row || row.usedAt || row.expiresAt.getTime() < Date.now()) return null
  return { id: row.id, userId: row.user.id, email: row.user.email }
}

export async function resetPassword(
  token: string,
  raw: unknown,
  opts: { ip?: string | null } = {},
  db: Db = prisma
): Promise<{ email: string }> {
  const input = resetPasswordSchema.parse(raw)
  const live = await findResetToken(token, db)
  if (!live)
    throw new ServiceError(
      "This reset link is invalid or has expired. Request a new one."
    )
  const passwordHash = await bcrypt.hash(input.password, 12)
  // Claim the token atomically so a link cannot be used twice concurrently.
  const claimed = await db.passwordResetToken.updateMany({
    where: { id: live.id, usedAt: null },
    data: { usedAt: new Date() },
  })
  if (claimed.count !== 1)
    throw new ServiceError(
      "This reset link is invalid or has expired. Request a new one."
    )
  await db.user.update({
    where: { id: live.userId },
    data: { passwordHash },
  })
  await writeAudit(
    {
      actorId: live.userId,
      action: "auth.password_reset",
      entityType: "User",
      entityId: live.userId,
      ip: opts.ip ?? null,
    },
    db
  )
  return { email: live.email }
}

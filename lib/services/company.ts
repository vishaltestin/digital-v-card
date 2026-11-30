import bcrypt from "bcryptjs"
import { z } from "zod"

import type { MemberRole } from "@/generated/prisma/client"
import { writeAudit } from "@/lib/audit"
import { prisma, type Db } from "@/lib/db"
import { appHost, appUrl } from "@/lib/env"
import { escapeHtml, layoutEmail, sendMail } from "@/lib/mailer"
import { assertCan, ROLE_LABELS } from "@/lib/rbac"
import { randomToken, secureToken } from "@/lib/tokens"
import { nullable } from "@/lib/validation/common"
import {
  brandingSettingsSchema,
  cardDesignSchema,
  cardTemplateSchema,
  customDomainSchema,
  DEFAULT_CARD_FIELDS,
  domainVerificationRecord,
  DEFAULT_QR,
  locationSchema,
  onboardingSchema,
  slugSchema,
} from "@/lib/validation/company"
import { acceptInviteSchema, inviteSchema } from "@/lib/validation/auth"

import { isUniqueViolation, ServiceError, type ActorContext } from "./context"

export async function isSlugAvailable(
  slug: string,
  db: Db = prisma
): Promise<boolean> {
  const parsed = slugSchema.safeParse(slug)
  if (!parsed.success) return false
  const existing = await db.company.findUnique({
    where: { slug: parsed.data },
    select: { id: true },
  })
  return !existing
}

export async function createCompanyWithOnboarding(
  userId: string,
  raw: unknown,
  opts: { ip?: string | null } = {},
  db: Db = prisma
) {
  const input = onboardingSchema.parse(raw)
  try {
    return await db.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: input.name,
          slug: input.slug,
          industry: input.industry,
          logoData: nullable(input.logoData),
          website: nullable(input.website),
          accentColor: input.accentColor.toUpperCase(),
          supportEmail: nullable(input.supportEmail),
          supportPhone: nullable(input.supportPhone),
          qrDefaults: { ...DEFAULT_QR, showLogo: Boolean(input.logoData) },
          cardFields: DEFAULT_CARD_FIELDS,
          onboardedAt: new Date(),
        },
      })
      await tx.officeLocation.create({
        data: {
          companyId: company.id,
          name: input.location.name,
          line1: input.location.line1,
          line2: nullable(input.location.line2),
          city: input.location.city,
          region: nullable(input.location.region),
          postalCode: nullable(input.location.postalCode),
          country: input.location.country,
          isPrimary: true,
        },
      })
      await tx.membership.create({
        data: { userId, companyId: company.id, role: "ADMIN" },
      })
      await tx.numberSequence.create({
        data: {
          companyId: company.id,
          key: "employee",
          prefix: "EMP",
          padding: 4,
          value: 0,
        },
      })
      await writeAudit(
        {
          companyId: company.id,
          actorId: userId,
          action: "company.created",
          entityType: "Company",
          entityId: company.id,
          metadata: { name: company.name, slug: company.slug },
          ip: opts.ip,
        },
        tx
      )
      return company
    })
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ServiceError("That workspace URL is taken", {
        slug: "That workspace URL is already taken",
      })
    }
    throw error
  }
}

export async function updateBranding(
  ctx: ActorContext,
  raw: unknown,
  db: Db = prisma
) {
  assertCan(ctx.role, "company:update")
  const input = brandingSettingsSchema.parse(raw)
  const company = await db.company.update({
    where: { id: ctx.companyId },
    data: {
      name: input.name,
      industry: input.industry,
      logoData: nullable(input.logoData),
      website: nullable(input.website),
      accentColor: input.accentColor.toUpperCase(),
      supportEmail: nullable(input.supportEmail),
      supportPhone: nullable(input.supportPhone),
    },
  })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "company.branding_updated",
      entityType: "Company",
      entityId: ctx.companyId,
      metadata: { name: input.name, accentColor: input.accentColor },
      ip: ctx.ip,
    },
    db
  )
  return company
}

export async function updateCardTemplate(
  ctx: ActorContext,
  raw: unknown,
  db: Db = prisma
) {
  assertCan(ctx.role, "company:update")
  const input = cardTemplateSchema.parse(raw)
  await db.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: ctx.companyId },
      data: { qrDefaults: input.qrDefaults, cardFields: input.cardFields },
    })
    // Card fields alter every employee's vCard payload — mark QR codes as regenerated.
    await tx.employee.updateMany({
      where: { companyId: ctx.companyId },
      data: { qrVersion: { increment: 1 }, qrUpdatedAt: new Date() },
    })
    await writeAudit(
      {
        companyId: ctx.companyId,
        actorId: ctx.userId,
        action: "company.card_template_updated",
        entityType: "Company",
        entityId: ctx.companyId,
        metadata: input,
        ip: ctx.ip,
      },
      tx
    )
  })
}

export async function updateCardDesign(
  ctx: ActorContext,
  raw: unknown,
  db: Db = prisma
) {
  assertCan(ctx.role, "company:update")
  const input = cardDesignSchema.parse(raw)
  // The design only changes the card page, not the QR payload: no re-issue.
  const cleared = await db.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: ctx.companyId },
      data: { cardTemplate: input.template },
    })
    const reset = input.applyToAll
      ? await tx.employee.updateMany({
          where: { companyId: ctx.companyId, cardTemplate: { not: null } },
          data: { cardTemplate: null },
        })
      : { count: 0 }
    await writeAudit(
      {
        companyId: ctx.companyId,
        actorId: ctx.userId,
        action: "company.card_design_updated",
        entityType: "Company",
        entityId: ctx.companyId,
        metadata: { template: input.template, overridesCleared: reset.count },
        ip: ctx.ip,
      },
      tx
    )
    return reset.count
  })
  return { template: input.template, overridesCleared: cleared }
}

// ─── Office locations ───────────────────────────────────────────────────────

export async function listLocations(companyId: string, db: Db = prisma) {
  return db.officeLocation.findMany({
    where: { companyId },
    orderBy: [{ isPrimary: "desc" }, { name: "asc" }],
    include: { _count: { select: { employees: true } } },
  })
}

function locationData(input: z.output<typeof locationSchema>) {
  return {
    name: input.name,
    line1: input.line1,
    line2: nullable(input.line2),
    city: input.city,
    region: nullable(input.region),
    postalCode: nullable(input.postalCode),
    country: input.country,
  }
}

export async function saveLocation(
  ctx: ActorContext,
  id: string | null,
  raw: unknown,
  db: Db = prisma
) {
  assertCan(ctx.role, "company:update")
  const input = locationSchema.parse(raw)
  if (id) {
    const existing = await db.officeLocation.findFirst({
      where: { id, companyId: ctx.companyId },
    })
    if (!existing) throw new ServiceError("Office not found")
    await db.$transaction([
      db.officeLocation.update({ where: { id }, data: locationData(input) }),
      db.employee.updateMany({
        where: { companyId: ctx.companyId, officeLocationId: id },
        data: { qrVersion: { increment: 1 }, qrUpdatedAt: new Date() },
      }),
    ])
  } else {
    const count = await db.officeLocation.count({
      where: { companyId: ctx.companyId },
    })
    await db.officeLocation.create({
      data: {
        ...locationData(input),
        companyId: ctx.companyId,
        isPrimary: count === 0,
      },
    })
  }
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: id ? "location.updated" : "location.created",
      entityType: "OfficeLocation",
      entityId: id,
      metadata: { name: input.name },
      ip: ctx.ip,
    },
    db
  )
}

export async function setPrimaryLocation(
  ctx: ActorContext,
  id: string,
  db: Db = prisma
) {
  assertCan(ctx.role, "company:update")
  const existing = await db.officeLocation.findFirst({
    where: { id, companyId: ctx.companyId },
  })
  if (!existing) throw new ServiceError("Office not found")
  await db.$transaction([
    db.officeLocation.updateMany({
      where: { companyId: ctx.companyId },
      data: { isPrimary: false },
    }),
    db.officeLocation.update({ where: { id }, data: { isPrimary: true } }),
  ])
}

export async function deleteLocation(
  ctx: ActorContext,
  id: string,
  db: Db = prisma
) {
  assertCan(ctx.role, "company:update")
  const existing = await db.officeLocation.findFirst({
    where: { id, companyId: ctx.companyId },
  })
  if (!existing) throw new ServiceError("Office not found")
  if (existing.isPrimary)
    throw new ServiceError(
      "Make another office primary before deleting this one"
    )
  await db.officeLocation.delete({ where: { id } })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "location.deleted",
      entityType: "OfficeLocation",
      entityId: id,
      metadata: { name: existing.name },
      ip: ctx.ip,
    },
    db
  )
}

// ─── Team & invitations ─────────────────────────────────────────────────────

export async function listTeam(companyId: string, db: Db = prisma) {
  const [members, invitations] = await Promise.all([
    db.membership.findMany({
      where: { companyId },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.invitation.findMany({
      where: { companyId, acceptedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
  ])
  return { members, invitations }
}

export async function inviteMember(
  ctx: ActorContext,
  raw: unknown,
  db: Db = prisma
) {
  assertCan(ctx.role, "team:manage")
  const input = inviteSchema.parse(raw)
  const email = input.email.toLowerCase()
  const existingMember = await db.membership.findFirst({
    where: { companyId: ctx.companyId, user: { email } },
  })
  if (existingMember)
    throw new ServiceError("Already a member", {
      email: "This person is already a member",
    })

  const company = await db.company.findUniqueOrThrow({
    where: { id: ctx.companyId },
  })
  const inviter = await db.user.findUnique({
    where: { id: ctx.userId },
    select: { name: true },
  })
  await db.invitation.deleteMany({
    where: { companyId: ctx.companyId, email, acceptedAt: null },
  })
  const invitation = await db.invitation.create({
    data: {
      companyId: ctx.companyId,
      email,
      role: input.role,
      token: secureToken(),
      invitedById: ctx.userId,
      expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    },
  })
  const link = `${appUrl()}/invite/${invitation.token}`
  const mail = await sendMail({
    to: email,
    subject: `You're invited to ${company.name} on Digital Fueled`,
    text: `${inviter?.name ?? "A teammate"} invited you to join ${company.name} as ${ROLE_LABELS[input.role]}.\n\nAccept: ${link}\n\nThis link expires in 7 days.`,
    html: layoutEmail(
      `Join ${company.name}`,
      `<p style="font-size:14px;line-height:1.6">${escapeHtml(inviter?.name ?? "A teammate")} invited you to join <b>${escapeHtml(company.name)}</b> as ${ROLE_LABELS[input.role]}.</p>
<p><a href="${link}" style="display:inline-block;background:#111;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-size:14px">Accept invitation</a></p>
<p style="font-size:12px;color:#666">This link expires in 7 days.</p>`
    ),
  })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "team.invited",
      entityType: "Invitation",
      entityId: invitation.id,
      metadata: { email, role: input.role, delivered: mail.delivered },
      ip: ctx.ip,
    },
    db
  )
  return { invitation, link, delivered: mail.delivered }
}

export async function revokeInvitation(
  ctx: ActorContext,
  id: string,
  db: Db = prisma
) {
  assertCan(ctx.role, "team:manage")
  const result = await db.invitation.deleteMany({
    where: { id, companyId: ctx.companyId, acceptedAt: null },
  })
  if (result.count === 0) throw new ServiceError("Invitation not found")
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "team.invite_revoked",
      entityType: "Invitation",
      entityId: id,
      ip: ctx.ip,
    },
    db
  )
}

async function adminCount(companyId: string, db: Db) {
  return db.membership.count({ where: { companyId, role: "ADMIN" } })
}

export async function updateMemberRole(
  ctx: ActorContext,
  membershipId: string,
  role: MemberRole,
  db: Db = prisma
) {
  assertCan(ctx.role, "team:manage")
  const membership = await db.membership.findFirst({
    where: { id: membershipId, companyId: ctx.companyId },
  })
  if (!membership) throw new ServiceError("Member not found")
  if (
    membership.role === "ADMIN" &&
    role !== "ADMIN" &&
    (await adminCount(ctx.companyId, db)) <= 1
  ) {
    throw new ServiceError("A workspace needs at least one Company Admin")
  }
  await db.membership.update({ where: { id: membershipId }, data: { role } })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "team.role_changed",
      entityType: "Membership",
      entityId: membershipId,
      metadata: { from: membership.role, to: role },
      ip: ctx.ip,
    },
    db
  )
}

export async function removeMember(
  ctx: ActorContext,
  membershipId: string,
  db: Db = prisma
) {
  assertCan(ctx.role, "team:manage")
  const membership = await db.membership.findFirst({
    where: { id: membershipId, companyId: ctx.companyId },
  })
  if (!membership) throw new ServiceError("Member not found")
  if (
    membership.role === "ADMIN" &&
    (await adminCount(ctx.companyId, db)) <= 1
  ) {
    throw new ServiceError("A workspace needs at least one Company Admin")
  }
  await db.membership.delete({ where: { id: membershipId } })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "team.removed",
      entityType: "Membership",
      entityId: membershipId,
      ip: ctx.ip,
    },
    db
  )
}

export async function getInvitation(token: string, db: Db = prisma) {
  const invitation = await db.invitation.findUnique({
    where: { token },
    include: { company: { select: { id: true, name: true, logoData: true } } },
  })
  if (
    !invitation ||
    invitation.acceptedAt ||
    invitation.expiresAt <= new Date()
  )
    return null
  return invitation
}

/**
 * Accept an invitation. Signed-in users join directly; new users provide a
 * name and password and an account is created for the invited email.
 */
export async function acceptInvitation(
  token: string,
  opts: { userId?: string | null; newAccount?: unknown },
  db: Db = prisma
): Promise<{ userId: string; companyId: string; email: string }> {
  const invitation = await getInvitation(token, db)
  if (!invitation)
    throw new ServiceError("This invitation is invalid or has expired")

  return db.$transaction(async (tx) => {
    let userId = opts.userId ?? null
    if (userId) {
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId } })
      if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
        throw new ServiceError(
          `This invitation was sent to ${invitation.email}`
        )
      }
    } else {
      const existing = await tx.user.findUnique({
        where: { email: invitation.email },
      })
      if (existing)
        throw new ServiceError(
          "An account already exists for this email — sign in to accept"
        )
      const input = acceptInviteSchema.parse(opts.newAccount)
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: invitation.email,
          passwordHash: await bcrypt.hash(input.password, 12),
        },
      })
      userId = user.id
    }
    await tx.membership.upsert({
      where: { userId_companyId: { userId, companyId: invitation.companyId } },
      create: {
        userId,
        companyId: invitation.companyId,
        role: invitation.role,
      },
      update: { role: invitation.role },
    })
    await tx.invitation.update({
      where: { id: invitation.id },
      data: { acceptedAt: new Date() },
    })
    await writeAudit(
      {
        companyId: invitation.companyId,
        actorId: userId,
        action: "team.joined",
        entityType: "Membership",
        metadata: { email: invitation.email, role: invitation.role },
      },
      tx
    )
    return { userId, companyId: invitation.companyId, email: invitation.email }
  })
}

// ─── Custom domain ──────────────────────────────────────────────────────────

export async function setCustomDomain(
  ctx: ActorContext,
  raw: unknown,
  db: Db = prisma
) {
  assertCan(ctx.role, "company:update")
  const { domain } = customDomainSchema.parse(raw)
  const appHostname = appHost().split(":")[0]
  if (domain === appHostname || domain.endsWith(`.${appHostname}`))
    throw new ServiceError("That domain belongs to the app itself", {
      domain: "Use a domain your company owns",
    })
  const token = randomToken(24)
  try {
    await db.company.update({
      where: { id: ctx.companyId },
      data: {
        customDomain: domain,
        customDomainToken: token,
        customDomainVerifiedAt: null,
      },
    })
  } catch (error) {
    if (isUniqueViolation(error))
      throw new ServiceError("Domain already connected", {
        domain: "Another workspace already uses this domain",
      })
    throw error
  }
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "company.domain_added",
      entityType: "Company",
      entityId: ctx.companyId,
      metadata: { domain },
      ip: ctx.ip,
    },
    db
  )
  return { domain, ...domainVerificationRecord(domain, token) }
}

export type TxtResolver = (host: string) => Promise<string[][]>

/**
 * Looks up `_digitalfueled.<domain>` and marks the domain verified when the
 * expected `df-verify=<token>` value is present.
 */
export async function verifyCustomDomain(
  ctx: ActorContext,
  resolveTxt: TxtResolver,
  db: Db = prisma
) {
  assertCan(ctx.role, "company:update")
  const company = await db.company.findUniqueOrThrow({
    where: { id: ctx.companyId },
    select: { customDomain: true, customDomainToken: true },
  })
  if (!company.customDomain || !company.customDomainToken)
    throw new ServiceError("Add a domain first")
  const record = domainVerificationRecord(
    company.customDomain,
    company.customDomainToken
  )
  let values: string[] = []
  try {
    values = (await resolveTxt(record.host)).map((chunks) => chunks.join(""))
  } catch {
    values = []
  }
  const verified = values.some((v) => v.trim() === record.value)
  if (!verified)
    throw new ServiceError(
      `TXT record not found yet on ${record.host}. DNS changes can take up to an hour.`
    )
  await db.company.update({
    where: { id: ctx.companyId },
    data: { customDomainVerifiedAt: new Date() },
  })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "company.domain_verified",
      entityType: "Company",
      entityId: ctx.companyId,
      metadata: { domain: company.customDomain },
      ip: ctx.ip,
    },
    db
  )
  return { domain: company.customDomain }
}

export async function removeCustomDomain(ctx: ActorContext, db: Db = prisma) {
  assertCan(ctx.role, "company:update")
  const company = await db.company.update({
    where: { id: ctx.companyId },
    data: {
      customDomain: null,
      customDomainToken: null,
      customDomainVerifiedAt: null,
    },
    select: { id: true },
  })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "company.domain_removed",
      entityType: "Company",
      entityId: company.id,
      ip: ctx.ip,
    },
    db
  )
}

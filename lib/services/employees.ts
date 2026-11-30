import type { Prisma } from "@/generated/prisma/client"
import { writeAudit } from "@/lib/audit"
import { assetBaseName, CARD_RELEVANT_FIELDS } from "@/lib/cards"
import { toCsv } from "@/lib/csv"
import { prisma, type Db } from "@/lib/db"
import { assertCan } from "@/lib/rbac"
import { nextEmployeeCode } from "@/lib/sequence"
import { cardSlugFor, randomToken } from "@/lib/tokens"
import { nullable } from "@/lib/validation/common"
import {
  CSV_COLUMNS,
  employeeSchema,
  type CsvRow,
} from "@/lib/validation/people"

import {
  isUniqueViolation,
  ServiceError,
  withTxRetry,
  type ActorContext,
} from "./context"

export const employeeInclude = {
  department: { select: { id: true, name: true, code: true } },
  officeLocation: true,
} satisfies Prisma.EmployeeInclude

export type EmployeeWithRelations = Prisma.EmployeeGetPayload<{
  include: typeof employeeInclude
}>

export type EmployeeFilters = {
  q?: string
  departmentId?: string
  status?: "all" | "active" | "inactive"
}

export function employeeWhere(
  companyId: string,
  filters: EmployeeFilters = {}
): Prisma.EmployeeWhereInput {
  const q = filters.q?.trim()
  return {
    companyId,
    ...(filters.departmentId
      ? {
          departmentId:
            filters.departmentId === "none" ? null : filters.departmentId,
        }
      : {}),
    ...(filters.status === "active" ? { isActive: true } : {}),
    ...(filters.status === "inactive" ? { isActive: false } : {}),
    ...(q
      ? {
          OR: [
            { firstName: { contains: q } },
            { lastName: { contains: q } },
            { workEmail: { contains: q } },
            { employeeCode: { contains: q } },
            { designation: { contains: q } },
          ],
        }
      : {}),
  }
}

export async function listEmployees(
  companyId: string,
  filters: EmployeeFilters = {},
  db: Db = prisma
) {
  return db.employee.findMany({
    where: employeeWhere(companyId, filters),
    include: employeeInclude,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  })
}

export async function getEmployee(
  companyId: string,
  id: string,
  db: Db = prisma
) {
  return db.employee.findFirst({
    where: { id, companyId },
    include: employeeInclude,
  })
}

async function assertRelations(
  companyId: string,
  departmentId: string | null,
  officeLocationId: string | null,
  db: Db | Prisma.TransactionClient
) {
  if (departmentId) {
    const dept = await db.department.findFirst({
      where: { id: departmentId, companyId },
      select: { id: true },
    })
    if (!dept)
      throw new ServiceError("Department not found", {
        departmentId: "Choose a department in this company",
      })
  }
  if (officeLocationId) {
    const loc = await db.officeLocation.findFirst({
      where: { id: officeLocationId, companyId },
      select: { id: true },
    })
    if (!loc)
      throw new ServiceError("Office not found", {
        officeLocationId: "Choose an office in this company",
      })
  }
}

function toData(input: ReturnType<typeof employeeSchema.parse>) {
  return {
    firstName: input.firstName,
    lastName: input.lastName,
    workEmail: input.workEmail.toLowerCase(),
    personalEmail: nullable(input.personalEmail),
    mobileCountryCode: nullable(input.mobileCountryCode),
    mobileNumber: nullable(input.mobileNumber),
    workCountryCode: nullable(input.workCountryCode),
    workNumber: nullable(input.workNumber),
    designation: input.designation,
    departmentId: nullable(input.departmentId),
    officeLocationId: nullable(input.officeLocationId),
    website: nullable(input.website),
    linkedinUrl: nullable(input.linkedinUrl),
    xUrl: nullable(input.xUrl),
    instagramUrl: nullable(input.instagramUrl),
    facebookUrl: nullable(input.facebookUrl),
    youtubeUrl: nullable(input.youtubeUrl),
    avatarData: nullable(input.avatarData),
    bio: nullable(input.bio),
    ...(input.cardTemplate !== undefined && {
      cardTemplate: nullable(input.cardTemplate),
    }),
    isActive: input.isActive,
  }
}

function duplicateEmail(error: unknown): never {
  if (isUniqueViolation(error)) {
    throw new ServiceError("Work email already in use", {
      workEmail: "Another employee already uses this email",
    })
  }
  throw error
}

/** Create an employee; the employee code, QR token and public slug are issued atomically. */
export async function createEmployee(
  ctx: ActorContext,
  raw: unknown,
  db: Db = prisma
) {
  assertCan(ctx.role, "employee:write")
  const input = employeeSchema.parse(raw)
  const data = toData(input)
  await assertRelations(
    ctx.companyId,
    data.departmentId,
    data.officeLocationId,
    db
  )
  try {
    return await withTxRetry(() =>
      db.$transaction(async (tx) => {
        const employeeCode = await nextEmployeeCode(tx, ctx.companyId)
        const qrToken = randomToken(10)
        const employee = await tx.employee.create({
          data: {
            ...data,
            companyId: ctx.companyId,
            employeeCode,
            qrToken,
            cardSlug: cardSlugFor(data.firstName, data.lastName, qrToken),
            deactivatedAt: data.isActive ? null : new Date(),
          },
          include: employeeInclude,
        })
        await writeAudit(
          {
            companyId: ctx.companyId,
            actorId: ctx.userId,
            action: "employee.created",
            entityType: "Employee",
            entityId: employee.id,
            metadata: {
              employeeCode,
              name: `${data.firstName} ${data.lastName}`,
            },
            ip: ctx.ip,
          },
          tx
        )
        return employee
      })
    )
  } catch (error) {
    duplicateEmail(error)
  }
}

export async function updateEmployee(
  ctx: ActorContext,
  id: string,
  raw: unknown,
  db: Db = prisma
) {
  assertCan(ctx.role, "employee:write")
  const input = employeeSchema.parse(raw)
  const data = toData(input)
  const existing = await db.employee.findFirst({
    where: { id, companyId: ctx.companyId },
  })
  if (!existing) throw new ServiceError("Employee not found")
  await assertRelations(
    ctx.companyId,
    data.departmentId,
    data.officeLocationId,
    db
  )

  const changed = CARD_RELEVANT_FIELDS.filter(
    (f) => (existing[f] ?? null) !== (data[f] ?? null)
  )
  const statusChanged = existing.isActive !== data.isActive
  try {
    const employee = await db.employee.update({
      where: { id },
      data: {
        ...data,
        ...(changed.length
          ? { qrVersion: { increment: 1 }, qrUpdatedAt: new Date() }
          : {}),
        ...(statusChanged
          ? { deactivatedAt: data.isActive ? null : new Date() }
          : {}),
      },
      include: employeeInclude,
    })
    await writeAudit(
      {
        companyId: ctx.companyId,
        actorId: ctx.userId,
        action: "employee.updated",
        entityType: "Employee",
        entityId: id,
        metadata: {
          changed: [...changed, ...(statusChanged ? ["isActive"] : [])],
        },
        ip: ctx.ip,
      },
      db
    )
    return { employee, qrRegenerated: changed.length > 0 }
  } catch (error) {
    duplicateEmail(error)
  }
}

/** Activate/deactivate one or many employees. Deactivation immediately blocks the public card. */
export async function setEmployeesActive(
  ctx: ActorContext,
  ids: string[],
  active: boolean,
  db: Db = prisma
) {
  assertCan(ctx.role, "employee:write")
  if (ids.length === 0) return 0
  const result = await db.employee.updateMany({
    where: { companyId: ctx.companyId, id: { in: ids }, isActive: !active },
    data: { isActive: active, deactivatedAt: active ? null : new Date() },
  })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: active ? "employee.activated" : "employee.deactivated",
      entityType: "Employee",
      metadata: { ids, count: result.count },
      ip: ctx.ip,
    },
    db
  )
  return result.count
}

export async function deleteEmployee(
  ctx: ActorContext,
  id: string,
  db: Db = prisma
) {
  assertCan(ctx.role, "employee:write")
  const existing = await db.employee.findFirst({
    where: { id, companyId: ctx.companyId },
  })
  if (!existing) throw new ServiceError("Employee not found")
  await db.employee.delete({ where: { id } })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "employee.deleted",
      entityType: "Employee",
      entityId: id,
      metadata: {
        employeeCode: existing.employeeCode,
        name: `${existing.firstName} ${existing.lastName}`,
      },
      ip: ctx.ip,
    },
    db
  )
}

/** Issue a fresh token + slug, invalidating previously printed Dynamic Card QR codes. */
export async function rotateQrToken(
  ctx: ActorContext,
  id: string,
  db: Db = prisma
) {
  assertCan(ctx.role, "employee:write")
  const existing = await db.employee.findFirst({
    where: { id, companyId: ctx.companyId },
  })
  if (!existing) throw new ServiceError("Employee not found")
  const qrToken = randomToken(10)
  const employee = await db.employee.update({
    where: { id },
    data: {
      qrToken,
      cardSlug: cardSlugFor(existing.firstName, existing.lastName, qrToken),
      qrVersion: { increment: 1 },
      qrUpdatedAt: new Date(),
    },
  })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "employee.qr_rotated",
      entityType: "Employee",
      entityId: id,
      metadata: { previousSlug: existing.cardSlug, newSlug: employee.cardSlug },
      ip: ctx.ip,
    },
    db
  )
  return employee
}

// ─── CSV import / export ────────────────────────────────────────────────────

export type ImportSummary = {
  created: number
  updated: number
  skipped: Array<{ line: number; reason: string }>
}

/**
 * Import already-validated CSV rows. Rows are matched to existing employees by
 * work email (update) or created with a fresh code + QR token.
 */
export async function importEmployees(
  ctx: ActorContext,
  rows: Array<{ line: number; data: CsvRow }>,
  db: Db = prisma
): Promise<ImportSummary> {
  assertCan(ctx.role, "employee:import")
  if (rows.length > 2000)
    throw new ServiceError("Import up to 2,000 rows at a time")
  const [departments, locations] = await Promise.all([
    db.department.findMany({
      where: { companyId: ctx.companyId },
      select: { id: true, code: true },
    }),
    db.officeLocation.findMany({
      where: { companyId: ctx.companyId },
      select: { id: true, name: true },
    }),
  ])
  const deptByCode = new Map(
    departments.map((d) => [d.code.toUpperCase(), d.id])
  )
  const locByName = new Map(locations.map((l) => [l.name.toLowerCase(), l.id]))
  const summary: ImportSummary = { created: 0, updated: 0, skipped: [] }

  for (const { line, data } of rows) {
    const departmentId = data.departmentCode
      ? deptByCode.get(data.departmentCode.toUpperCase())
      : null
    if (data.departmentCode && !departmentId) {
      summary.skipped.push({
        line,
        reason: `Unknown departmentCode "${data.departmentCode}"`,
      })
      continue
    }
    const officeLocationId = data.officeLocation
      ? locByName.get(data.officeLocation.toLowerCase())
      : null
    if (data.officeLocation && !officeLocationId) {
      summary.skipped.push({
        line,
        reason: `Unknown officeLocation "${data.officeLocation}"`,
      })
      continue
    }
    const fields = {
      firstName: data.firstName,
      lastName: data.lastName,
      personalEmail: nullable(data.personalEmail),
      mobileCountryCode: nullable(data.mobileCountryCode),
      mobileNumber: nullable(data.mobileNumber),
      workCountryCode: nullable(data.workCountryCode),
      workNumber: nullable(data.workNumber),
      designation: data.designation,
      departmentId: departmentId ?? null,
      officeLocationId: officeLocationId ?? null,
      website: nullable(data.website),
      linkedinUrl: nullable(data.linkedinUrl),
      ...(data.xUrl !== undefined && { xUrl: nullable(data.xUrl) }),
      ...(data.instagramUrl !== undefined && {
        instagramUrl: nullable(data.instagramUrl),
      }),
      ...(data.facebookUrl !== undefined && {
        facebookUrl: nullable(data.facebookUrl),
      }),
      ...(data.youtubeUrl !== undefined && {
        youtubeUrl: nullable(data.youtubeUrl),
      }),
      bio: nullable(data.bio),
      isActive: data.isActive,
    }
    const existing = await db.employee.findUnique({
      where: {
        companyId_workEmail: {
          companyId: ctx.companyId,
          workEmail: data.workEmail,
        },
      },
    })
    if (existing) {
      await db.employee.update({
        where: { id: existing.id },
        data: {
          ...fields,
          qrVersion: { increment: 1 },
          qrUpdatedAt: new Date(),
          deactivatedAt: fields.isActive
            ? null
            : (existing.deactivatedAt ?? new Date()),
        },
      })
      summary.updated++
    } else {
      await withTxRetry(() =>
        db.$transaction(async (tx) => {
          const employeeCode = await nextEmployeeCode(tx, ctx.companyId)
          const qrToken = randomToken(10)
          await tx.employee.create({
            data: {
              ...fields,
              workEmail: data.workEmail,
              companyId: ctx.companyId,
              employeeCode,
              qrToken,
              cardSlug: cardSlugFor(fields.firstName, fields.lastName, qrToken),
              deactivatedAt: fields.isActive ? null : new Date(),
            },
          })
        })
      )
      summary.created++
    }
  }
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: "employee.imported",
      entityType: "Employee",
      metadata: {
        created: summary.created,
        updated: summary.updated,
        skipped: summary.skipped.length,
      },
      ip: ctx.ip,
    },
    db
  )
  return summary
}

export const EXPORT_COLUMNS = [
  "employeeCode",
  ...CSV_COLUMNS,
  "cardSlug",
  "createdAt",
] as const

export function employeesToCsv(employees: EmployeeWithRelations[]): string {
  return toCsv(
    [...EXPORT_COLUMNS],
    employees.map((e) => [
      e.employeeCode,
      e.firstName,
      e.lastName,
      e.workEmail,
      e.personalEmail,
      e.mobileCountryCode,
      e.mobileNumber,
      e.workCountryCode,
      e.workNumber,
      e.designation,
      e.department?.code,
      e.officeLocation?.name,
      e.website,
      e.linkedinUrl,
      e.xUrl,
      e.instagramUrl,
      e.facebookUrl,
      e.youtubeUrl,
      e.bio,
      e.isActive ? "true" : "false",
      e.cardSlug,
      e.createdAt,
    ])
  )
}

export function csvTemplate(): string {
  return toCsv(
    [...CSV_COLUMNS],
    [
      [
        "Ananya",
        "Rao",
        "ananya.rao@example.com",
        "",
        "+91",
        "98100 12345",
        "+91",
        "11 4050 6000",
        "Product Designer",
        "ENG",
        "Headquarters",
        "https://example.com",
        "https://www.linkedin.com/in/ananya-rao",
        "https://x.com/ananyarao",
        "",
        "",
        "",
        "Designs onboarding flows.",
        "true",
      ],
    ]
  )
}

export { assetBaseName }

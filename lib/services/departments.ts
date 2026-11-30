import { writeAudit } from "@/lib/audit"
import { prisma, type Db } from "@/lib/db"
import { assertCan } from "@/lib/rbac"
import { nullable } from "@/lib/validation/common"
import { departmentSchema } from "@/lib/validation/people"

import { isUniqueViolation, ServiceError, type ActorContext } from "./context"

export type DepartmentRow = Awaited<ReturnType<typeof listDepartments>>[number]

export async function listDepartments(
  companyId: string,
  opts: { includeArchived?: boolean; q?: string } = {},
  db: Db = prisma
) {
  const q = opts.q?.trim()
  const departments = await db.department.findMany({
    where: {
      companyId,
      ...(opts.includeArchived ? {} : { archivedAt: null }),
      ...(q
        ? { OR: [{ name: { contains: q } }, { code: { contains: q } }] }
        : {}),
    },
    include: {
      head: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          designation: true,
        },
      },
      _count: { select: { employees: { where: { isActive: true } } } },
    },
    orderBy: [{ archivedAt: "asc" }, { name: "asc" }],
  })
  return departments.map((d) => ({
    id: d.id,
    name: d.name,
    code: d.code,
    description: d.description,
    archivedAt: d.archivedAt,
    head: d.head,
    activeEmployees: d._count.employees,
    createdAt: d.createdAt,
  }))
}

async function assertHead(companyId: string, headId: string | null, db: Db) {
  if (!headId) return
  const head = await db.employee.findFirst({
    where: { id: headId, companyId },
    select: { id: true },
  })
  if (!head)
    throw new ServiceError(
      "Department head must be an employee of this company",
      { headId: "Not found" }
    )
}

export async function saveDepartment(
  ctx: ActorContext,
  id: string | null,
  raw: unknown,
  db: Db = prisma
) {
  assertCan(ctx.role, "department:write")
  const input = departmentSchema.parse(raw)
  const headId = nullable(input.headId)
  await assertHead(ctx.companyId, headId, db)
  const data = {
    name: input.name,
    code: input.code.toUpperCase(),
    description: nullable(input.description),
    headId,
  }
  try {
    let department
    if (id) {
      const existing = await db.department.findFirst({
        where: { id, companyId: ctx.companyId },
      })
      if (!existing) throw new ServiceError("Department not found")
      department = await db.department.update({ where: { id }, data })
      if (existing.name !== data.name) {
        await db.employee.updateMany({
          where: { companyId: ctx.companyId, departmentId: id },
          data: { qrVersion: { increment: 1 }, qrUpdatedAt: new Date() },
        })
      }
    } else {
      department = await db.department.create({
        data: { ...data, companyId: ctx.companyId },
      })
    }
    await writeAudit(
      {
        companyId: ctx.companyId,
        actorId: ctx.userId,
        action: id ? "department.updated" : "department.created",
        entityType: "Department",
        entityId: department.id,
        metadata: { name: data.name, code: data.code },
        ip: ctx.ip,
      },
      db
    )
    return department
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ServiceError("Department code already in use", {
        code: "This code is already used",
      })
    }
    throw error
  }
}

export async function setDepartmentArchived(
  ctx: ActorContext,
  id: string,
  archived: boolean,
  db: Db = prisma
) {
  assertCan(ctx.role, "department:write")
  const existing = await db.department.findFirst({
    where: { id, companyId: ctx.companyId },
  })
  if (!existing) throw new ServiceError("Department not found")
  await db.department.update({
    where: { id },
    data: { archivedAt: archived ? new Date() : null },
  })
  await writeAudit(
    {
      companyId: ctx.companyId,
      actorId: ctx.userId,
      action: archived ? "department.archived" : "department.restored",
      entityType: "Department",
      entityId: id,
      metadata: { name: existing.name },
      ip: ctx.ip,
    },
    db
  )
}

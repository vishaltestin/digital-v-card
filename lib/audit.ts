import type { Prisma } from "@/generated/prisma/client"
import { prisma, type Db } from "@/lib/db"

export type AuditInput = {
  companyId?: string | null
  actorId?: string | null
  action: string
  entityType: string
  entityId?: string | null
  metadata?: Prisma.InputJsonValue
  ip?: string | null
}

type AuditWriter = Pick<Db, "auditLog">

export async function writeAudit(input: AuditInput, db: AuditWriter = prisma) {
  await db.auditLog.create({
    data: {
      companyId: input.companyId ?? null,
      actorId: input.actorId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      metadata: input.metadata,
      ip: input.ip ?? null,
    },
  })
}

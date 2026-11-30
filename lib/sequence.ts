import { randomUUID } from "node:crypto"

import type { Prisma } from "@/generated/prisma/client"

type Tx = Prisma.TransactionClient

export function formatSequence(prefix: string, value: number, padding: number) {
  return `${prefix}-${String(value).padStart(padding, "0")}`
}

/**
 * Atomically reserve the next value of a per-company `NumberSequence`.
 * Must run inside a transaction so the reserved number and the row that uses
 * it commit together. MySQL row locks on the upserted row serialise callers.
 */
export async function nextSequenceValue(
  tx: Tx,
  companyId: string,
  key: string,
  defaults: { prefix?: string; padding?: number } = {}
): Promise<string> {
  // A single locking INSERT … ON DUPLICATE KEY UPDATE takes the row lock first,
  // so concurrent callers queue on it instead of failing under MariaDB's
  // snapshot-isolation check (error 1020) the way a read-then-write upsert does.
  const prefix = defaults.prefix ?? "EMP"
  const padding = defaults.padding ?? 4
  await tx.$executeRaw`
    INSERT INTO \`NumberSequence\` (\`id\`, \`companyId\`, \`key\`, \`prefix\`, \`padding\`, \`value\`, \`updatedAt\`)
    VALUES (${`seq_${randomUUID().replace(/-/g, "")}`}, ${companyId}, ${key}, ${prefix}, ${padding}, 1, NOW(3))
    ON DUPLICATE KEY UPDATE \`value\` = \`value\` + 1, \`updatedAt\` = NOW(3)`
  const rows = await tx.$queryRaw<
    Array<{ prefix: string; padding: number; value: number }>
  >`
    SELECT \`prefix\`, \`padding\`, \`value\` FROM \`NumberSequence\`
    WHERE \`companyId\` = ${companyId} AND \`key\` = ${key} FOR UPDATE`
  const seq = rows[0]
  if (!seq) throw new Error(`Sequence ${key} could not be reserved`)
  return formatSequence(seq.prefix, Number(seq.value), Number(seq.padding))
}

export function nextEmployeeCode(tx: Tx, companyId: string) {
  return nextSequenceValue(tx, companyId, "employee", {
    prefix: "EMP",
    padding: 4,
  })
}

import type { Metadata } from "next"
import Link from "next/link"

import { PageHeader } from "@/components/dashboard/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { prisma } from "@/lib/db"
import { formatDateTime, humanizeAction } from "@/lib/format"
import { requireWorkspace } from "@/lib/session"

export const metadata: Metadata = { title: "Audit log" }

const PAGE_SIZE = 50

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; entity?: string }>
}) {
  const sp = await searchParams
  const ws = await requireWorkspace("audit:read")
  const page = Math.max(1, Number(sp.page ?? 1) || 1)
  const entity =
    sp.entity && /^[A-Za-z]+$/.test(sp.entity) ? sp.entity : undefined
  const where = {
    companyId: ws.company.id,
    ...(entity ? { entityType: entity } : {}),
  }
  const [rows, total, entities] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { actor: { select: { name: true, email: true } } },
    }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.groupBy({
      by: ["entityType"],
      where: { companyId: ws.company.id },
      _count: { _all: true },
    }),
  ])
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const href = (p: number, e?: string) => {
    const q = new URLSearchParams()
    if (p > 1) q.set("page", String(p))
    if (e) q.set("entity", e)
    const s = q.toString()
    return `/dashboard/audit${s ? `?${s}` : ""}`
  }

  return (
    <>
      <PageHeader
        crumbs={[
          { label: ws.company.name, href: "/dashboard" },
          { label: "Audit log" },
        ]}
        title="Audit log"
        description="Every change made in this workspace: who made it, what changed and when."
      />
      <div className="grid gap-4 p-6">
        <div className="flex flex-wrap gap-2">
          <Button asChild size="xs" variant={!entity ? "secondary" : "ghost"}>
            <Link href={href(1)}>All</Link>
          </Button>
          {entities.map((e) => (
            <Button
              key={e.entityType}
              asChild
              size="xs"
              variant={entity === e.entityType ? "secondary" : "ghost"}
            >
              <Link href={href(1, e.entityType)}>
                {e.entityType}
                <span className="font-mono text-muted-foreground tabular-nums">
                  {e._count._all}
                </span>
              </Link>
            </Button>
          ))}
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-xs">When</TableHead>
                <TableHead className="text-xs">Actor</TableHead>
                <TableHead className="text-xs">Action</TableHead>
                <TableHead className="text-xs">Entity</TableHead>
                <TableHead className="text-xs">Details</TableHead>
                <TableHead className="text-xs">IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                    {formatDateTime(r.createdAt)}
                  </TableCell>
                  <TableCell>
                    <p className="text-sm">{r.actor?.name ?? "System"}</p>
                    {r.actor ? (
                      <p className="font-mono text-xs text-muted-foreground">
                        {r.actor.email}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-sm">
                    {humanizeAction(r.action)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="neutral" className="font-mono text-[10px]">
                      {r.entityType}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-md">
                    <code className="block truncate font-mono text-[11px] text-muted-foreground">
                      {r.metadata ? JSON.stringify(r.metadata) : "—"}
                    </code>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {r.ip ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No audit events yet.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
          <div className="flex items-center justify-between border-t px-4 py-2 text-xs text-muted-foreground">
            <span className="font-mono tabular-nums">
              {total} events · page {page}/{pages}
            </span>
            <div className="flex gap-1">
              {page > 1 ? (
                <Button asChild size="xs" variant="ghost">
                  <Link href={href(page - 1, entity)}>Previous</Link>
                </Button>
              ) : null}
              {page < pages ? (
                <Button asChild size="xs" variant="ghost">
                  <Link href={href(page + 1, entity)}>Next</Link>
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

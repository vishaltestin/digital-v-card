import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowDownRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  CircleIcon,
  ShieldAlertIcon,
} from "lucide-react"

import { HeadcountChart, ScanTrendChart } from "@/components/dashboard/charts"
import { PageHeader } from "@/components/dashboard/page-header"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { prisma } from "@/lib/db"
import {
  formatDelta,
  formatNumber,
  humanizeAction,
  relativeTime,
} from "@/lib/format"
import { workspaceOverview } from "@/lib/services/analytics"
import { requireWorkspace } from "@/lib/session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Overview" }

const DEVICE_LABELS = {
  IOS: "iPhone / iPad",
  ANDROID: "Android",
  DESKTOP: "Desktop",
  OTHER: "Other",
} as const

function Delta({ current, previous }: { current: number; previous: number }) {
  const d = formatDelta(current, previous)
  const Icon = d.trend === "down" ? ArrowDownRightIcon : ArrowUpRightIcon
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-0.5 rounded-md border px-1.5 font-mono text-[11px] font-medium tabular-nums",
        d.trend === "up" &&
          "border-success-border bg-success-subtle text-success",
        d.trend === "down" &&
          "border-danger-border bg-danger-subtle text-destructive",
        d.trend === "flat" && "border-border bg-subtle text-muted-foreground"
      )}
    >
      {d.trend !== "flat" ? <Icon className="size-3" /> : null}
      {d.label}
    </span>
  )
}

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>
}) {
  const { denied } = await searchParams
  const ws = await requireWorkspace()
  const [data, recent, locations] = await Promise.all([
    workspaceOverview(ws.company.id),
    ws.can("audit:read")
      ? prisma.auditLog.findMany({
          where: { companyId: ws.company.id },
          orderBy: { createdAt: "desc" },
          take: 6,
          include: { actor: { select: { name: true } } },
        })
      : Promise.resolve([]),
    prisma.officeLocation.count({ where: { companyId: ws.company.id } }),
  ])
  const { totals, period } = data
  const deviceTotal = data.devices.reduce((s, d) => s + d.count, 0)
  const now = new Date()

  const setup = [
    { done: true, label: "Create workspace", href: "/dashboard/settings" },
    {
      done: locations > 0,
      label: "Add an office location",
      href: "/dashboard/settings?tab=locations",
    },
    {
      done: totals.departments > 0,
      label: "Create departments",
      href: "/dashboard/departments",
    },
    {
      done: totals.employees > 0,
      label: "Add employees",
      href: "/dashboard/employees",
    },
    {
      done: totals.views + totals.saves > 0,
      label: "Get your first scan",
      href: "/dashboard/qr",
    },
  ]
  const setupDone = setup.filter((s) => s.done).length

  const metrics = [
    {
      label: "Total employees",
      value: totals.employees,
      foot: (
        <span className="text-xs text-muted-foreground">
          {formatNumber(totals.activeEmployees)} active
        </span>
      ),
    },
    {
      label: "Departments",
      value: totals.departments,
      foot: (
        <span className="text-xs text-muted-foreground">
          {data.headcount.length} with headcount
        </span>
      ),
    },
    {
      label: "Active QR cards",
      value: totals.activeCards,
      foot: (
        <span className="text-xs text-muted-foreground">
          {formatNumber(totals.employees - totals.activeCards)} disabled
        </span>
      ),
    },
    {
      label: "Card scans / saves",
      value: `${formatNumber(totals.views)} / ${formatNumber(totals.saves)}`,
      foot: (
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          30d{" "}
          <Delta
            current={period.views + period.saves}
            previous={period.prevViews + period.prevSaves}
          />
        </span>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        crumbs={[
          { label: ws.company.name, href: "/dashboard" },
          { label: "Overview" },
        ]}
        title="Overview"
        description="Headcount, QR cards and scan activity across your workspace."
        actions={
          ws.can("employee:write") ? (
            <>
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/qr">Print center</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/dashboard/employees?new=1">Add employee</Link>
              </Button>
            </>
          ) : null
        }
      />

      <div className="grid gap-4 p-4 sm:gap-6 sm:p-6">
        {denied ? (
          <Alert>
            <ShieldAlertIcon />
            <AlertTitle>That page needs a different role</AlertTitle>
            <AlertDescription>
              Ask a Company Admin to change your role if you need access.
            </AlertDescription>
          </Alert>
        ) : null}

        {/* Compact metric strip */}
        <section
          aria-label="Key metrics"
          className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4"
        >
          {metrics.map((m) => (
            <div
              key={m.label}
              className="flex flex-col gap-1 bg-card px-4 py-3"
            >
              <span className="text-2xs font-medium tracking-[0.06em] text-muted-foreground uppercase">
                {m.label}
              </span>
              <span className="font-mono text-2xl leading-8 font-semibold tracking-[-0.02em] tabular-nums">
                {typeof m.value === "number" ? formatNumber(m.value) : m.value}
              </span>
              {m.foot}
            </div>
          ))}
        </section>

        {setupDone < setup.length && ws.can("employee:write") ? (
          <section className="rounded-lg border bg-card">
            <div className="flex items-center justify-between gap-4 border-b px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold">Finish setting up</h2>
                <p className="text-xs text-muted-foreground">
                  {setupDone} of {setup.length} done
                </p>
              </div>
              <Progress
                value={(setupDone / setup.length) * 100}
                className="h-1 w-40"
              />
            </div>
            <ul className="grid divide-y sm:grid-cols-5 sm:divide-x sm:divide-y-0">
              {setup.map((s) => (
                <li key={s.label}>
                  <Link
                    href={s.href}
                    className="flex items-center gap-2 px-4 py-3 text-[13px] hover:bg-subtle"
                  >
                    {s.done ? (
                      <CheckIcon className="size-4 text-success" />
                    ) : (
                      <CircleIcon className="size-4 text-muted-foreground" />
                    )}
                    <span
                      className={cn(
                        s.done && "text-muted-foreground line-through"
                      )}
                    >
                      {s.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <section className="rounded-lg border bg-card">
            <div className="flex items-start justify-between border-b px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold">
                  Scans and saves, last 30 days
                </h2>
                <p className="text-xs text-muted-foreground">
                  Dynamic Card views and .vcf downloads. Instant vCard scans
                  work offline, so they can&apos;t be counted.
                </p>
              </div>
              <div className="hidden gap-6 text-right sm:flex">
                <div>
                  <p className="text-2xs tracking-[0.06em] text-muted-foreground uppercase">
                    Scans
                  </p>
                  <p className="flex items-center gap-1.5 font-mono text-sm tabular-nums">
                    {formatNumber(period.views)}{" "}
                    <Delta current={period.views} previous={period.prevViews} />
                  </p>
                </div>
                <div>
                  <p className="text-2xs tracking-[0.06em] text-muted-foreground uppercase">
                    Saves
                  </p>
                  <p className="flex items-center gap-1.5 font-mono text-sm tabular-nums">
                    {formatNumber(period.saves)}{" "}
                    <Delta current={period.saves} previous={period.prevSaves} />
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4">
              <ScanTrendChart data={data.trend} />
            </div>
          </section>

          <section className="rounded-lg border bg-card">
            <div className="border-b px-4 py-3">
              <h2 className="text-sm font-semibold">Headcount by department</h2>
              <p className="text-xs text-muted-foreground">
                Active employees only
              </p>
            </div>
            <div className="p-4">
              {data.headcount.length ? (
                <HeadcountChart data={data.headcount} />
              ) : (
                <div className="flex h-40 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                  No departments yet
                  {ws.can("department:write") ? (
                    <Button asChild size="sm" variant="outline">
                      <Link href="/dashboard/departments?new=1">
                        Create department
                      </Link>
                    </Button>
                  ) : null}
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="rounded-lg border bg-card">
            <div className="border-b px-4 py-3">
              <h2 className="text-sm font-semibold">Most scanned cards</h2>
              <p className="text-xs text-muted-foreground">Last 30 days</p>
            </div>
            {data.top.length ? (
              <ol className="divide-y">
                {data.top.map((t, i) => (
                  <li key={t.id}>
                    <Link
                      href={`/dashboard/employees/${t.id}`}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-subtle"
                    >
                      <span className="w-4 font-mono text-xs text-muted-foreground tabular-nums">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{t.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {t.designation}
                        </p>
                      </div>
                      <span className="font-mono text-sm tabular-nums">
                        {formatNumber(t.events)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                No scans recorded yet.
              </p>
            )}
          </section>

          <section className="rounded-lg border bg-card">
            <div className="border-b px-4 py-3">
              <h2 className="text-sm font-semibold">Devices</h2>
              <p className="text-xs text-muted-foreground">
                Share of scans and saves, last 30 days
              </p>
            </div>
            <div className="grid gap-4 p-4">
              {(["IOS", "ANDROID", "DESKTOP", "OTHER"] as const).map((key) => {
                const count =
                  data.devices.find((d) => d.device === key)?.count ?? 0
                const pct = deviceTotal
                  ? Math.round((count / deviceTotal) * 100)
                  : 0
                return (
                  <div key={key} className="grid gap-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span>{DEVICE_LABELS[key]}</span>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {formatNumber(count)} · {pct}%
                      </span>
                    </div>
                    <Progress
                      value={pct}
                      className="h-1 [&>[data-slot=progress-indicator]]:bg-chart-4"
                    />
                  </div>
                )
              })}
            </div>
          </section>

          <section className="rounded-lg border bg-card">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <div>
                <h2 className="text-sm font-semibold">Recent activity</h2>
                <p className="text-xs text-muted-foreground">
                  From the audit log
                </p>
              </div>
              {ws.can("audit:read") ? (
                <Button asChild variant="ghost" size="xs">
                  <Link href="/dashboard/audit">
                    View all <ArrowRightIcon data-icon="inline-end" />
                  </Link>
                </Button>
              ) : null}
            </div>
            {ws.can("audit:read") ? (
              recent.length ? (
                <ul className="divide-y">
                  {recent.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm">
                          {humanizeAction(r.action)}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {r.actor?.name ?? "System"}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">
                        {relativeTime(r.createdAt, now)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No activity yet.
                </p>
              )
            ) : (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                <Badge variant="neutral">Admin only</Badge>
                <p className="mt-2">
                  Only Company Admins can see the audit log.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

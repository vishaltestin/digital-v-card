import type { Metadata } from "next"
import Link from "next/link"
import { BarChart3Icon } from "lucide-react"

import { ScanTrendChart } from "@/components/dashboard/charts"
import { PageHeader } from "@/components/dashboard/page-header"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { prisma } from "@/lib/db"
import { formatDelta, formatNumber, relativeTime } from "@/lib/format"
import { advancedAnalytics, parseRange } from "@/lib/services/analytics"
import { requireWorkspace } from "@/lib/session"
import { cn } from "@/lib/utils"

import { AnalyticsFilters } from "./analytics-filters"

export const metadata: Metadata = { title: "Analytics" }

const CHANNEL_LABELS = {
  QR: "QR code",
  NFC: "NFC tap",
  LINK: "Shared link",
} as const
const DEVICE_LABELS = {
  IOS: "iPhone / iPad",
  ANDROID: "Android",
  DESKTOP: "Desktop",
  OTHER: "Other",
} as const

function pct(v: number) {
  return `${(Math.round(v * 1000) / 10).toFixed(1)}%`
}

function Trend({ current, previous }: { current: number; previous: number }) {
  const d = formatDelta(current, previous)
  return (
    <Badge
      variant={
        d.trend === "up" ? "success" : d.trend === "down" ? "danger" : "neutral"
      }
      className="font-mono text-[11px]"
    >
      {d.label}
    </Badge>
  )
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; department?: string }>
}) {
  const sp = await searchParams
  const ws = await requireWorkspace()
  const range = parseRange(sp.range)
  const departments = await prisma.department.findMany({
    where: { companyId: ws.company.id, archivedAt: null },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  })
  const department =
    sp.department && departments.some((d) => d.id === sp.department)
      ? sp.department
      : "all"
  const data = await advancedAnalytics(ws.company.id, {
    days: range,
    departmentId: department === "all" ? null : department,
  })
  const now = new Date()
  const { totals } = data
  const channelTotal = data.channels.reduce((s, c) => s + c.views + c.saves, 0)
  const deviceTotal = data.devices.reduce((s, d) => s + d.count, 0)
  const heatMax = Math.max(1, ...data.heatmap.cells.flat())

  const metrics = [
    {
      label: "Card scans",
      value: formatNumber(totals.views),
      foot: <Trend current={totals.views} previous={totals.prevViews} />,
    },
    {
      label: "Contact saves",
      value: formatNumber(totals.saves),
      foot: <Trend current={totals.saves} previous={totals.prevSaves} />,
    },
    {
      label: "Save rate",
      value: pct(totals.saveRate),
      foot: (
        <span className="text-xs text-muted-foreground">saves ÷ scans</span>
      ),
    },
    {
      label: "NFC taps",
      value: formatNumber(totals.nfc),
      foot: (
        <span className="text-xs text-muted-foreground">
          {channelTotal ? pct(totals.nfc / channelTotal) : "0.0%"} of activity
        </span>
      ),
    },
    {
      label: "Cards reached",
      value: `${formatNumber(totals.cardsReached)} / ${formatNumber(totals.activeCards)}`,
      foot: (
        <span className="text-xs text-muted-foreground">
          active cards scanned at least once
        </span>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        crumbs={[
          { label: ws.company.name, href: "/dashboard" },
          { label: "Analytics" },
        ]}
        title="Card analytics"
        description="Scans, saves, channels and timing for every digital business card."
      />
      <div className="grid gap-4 p-4 sm:gap-6 sm:p-6">
        <AnalyticsFilters
          range={range}
          department={department}
          departments={departments}
          canExport={ws.can("employee:export")}
        />

        <section
          aria-label="Key metrics"
          className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-3 xl:grid-cols-5"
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
                {m.value}
              </span>
              <span>{m.foot}</span>
            </div>
          ))}
        </section>

        <div className="grid gap-4 sm:gap-6 xl:grid-cols-[1.6fr_1fr]">
          <section className="rounded-lg border bg-card">
            <div className="border-b px-4 py-3">
              <h2 className="text-sm font-semibold">
                Scans and saves, last {range} days
              </h2>
              <p className="text-xs text-muted-foreground">
                Dynamic Card views, NFC taps and .vcf downloads. Instant vCard
                scans happen offline and aren&apos;t counted.
              </p>
            </div>
            <div className="p-4">
              <ScanTrendChart data={data.trend} />
            </div>
          </section>

          <section className="grid content-start rounded-lg border bg-card">
            <div className="border-b px-4 py-3">
              <h2 className="text-sm font-semibold">Channels</h2>
              <p className="text-xs text-muted-foreground">
                How people reached the card
              </p>
            </div>
            <div className="grid gap-4 p-4">
              <div className="flex h-2 overflow-hidden rounded-full bg-muted">
                {data.channels.map((c, i) => {
                  const share = channelTotal
                    ? ((c.views + c.saves) / channelTotal) * 100
                    : 0
                  return (
                    <span
                      key={c.key}
                      style={{ width: `${share}%` }}
                      className={cn(
                        i === 0 && "bg-chart-1",
                        i === 1 && "bg-chart-4",
                        i === 2 && "bg-chart-2"
                      )}
                    />
                  )
                })}
              </div>
              <table className="w-full text-[13px]">
                <thead className="text-2xs tracking-[0.06em] text-muted-foreground uppercase">
                  <tr>
                    <th className="pb-2 text-left font-medium">Channel</th>
                    <th className="pb-2 text-right font-medium">Scans</th>
                    <th className="pb-2 text-right font-medium">Saves</th>
                    <th className="pb-2 text-right font-medium">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y border-t">
                  {data.channels.map((c, i) => (
                    <tr key={c.key}>
                      <td className="py-2">
                        <span className="flex items-center gap-2">
                          <span
                            className={cn(
                              "size-2 rounded-[2px]",
                              i === 0 && "bg-chart-1",
                              i === 1 && "bg-chart-4",
                              i === 2 && "bg-chart-2"
                            )}
                          />
                          {CHANNEL_LABELS[c.key]}
                        </span>
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums">
                        {formatNumber(c.views)}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums">
                        {formatNumber(c.saves)}
                      </td>
                      <td className="py-2 text-right font-mono text-muted-foreground tabular-nums">
                        {pct(c.views ? c.saves / c.views : 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="grid gap-2 border-t pt-4">
                <p className="text-2xs font-medium tracking-[0.06em] text-muted-foreground uppercase">
                  Devices
                </p>
                {data.devices.map((d) => {
                  const share = deviceTotal ? (d.count / deviceTotal) * 100 : 0
                  return (
                    <div
                      key={d.key}
                      className="grid grid-cols-[7rem_1fr_3.5rem] items-center gap-3 text-[13px]"
                    >
                      <span>{DEVICE_LABELS[d.key]}</span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full bg-chart-4"
                          style={{ width: `${share}%` }}
                        />
                      </span>
                      <span className="text-right font-mono text-xs text-muted-foreground tabular-nums">
                        {Math.round(share)}%
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        </div>

        <div className="grid gap-4 sm:gap-6 xl:grid-cols-[1.6fr_1fr]">
          <section className="min-w-0 rounded-lg border bg-card">
            <div className="border-b px-4 py-3">
              <h2 className="text-sm font-semibold">When cards get scanned</h2>
              <p className="text-xs text-muted-foreground">
                Day of week × hour, {data.timeZone}
              </p>
            </div>
            <div className="overflow-x-auto p-4">
              <div className="grid min-w-[560px] grid-cols-[2.5rem_repeat(24,minmax(0,1fr))] gap-[3px]">
                <span />
                {Array.from({ length: 24 }, (_, h) => (
                  <span
                    key={h}
                    className="text-center font-mono text-[10px] text-muted-foreground"
                  >
                    {h % 3 === 0 ? String(h).padStart(2, "0") : ""}
                  </span>
                ))}
                {data.heatmap.days.map((day, di) => (
                  <div key={day} className="contents">
                    <span className="self-center text-[11px] text-muted-foreground">
                      {day}
                    </span>
                    {data.heatmap.cells[di].map((v, h) => (
                      <span
                        key={h}
                        title={`${day} ${String(h).padStart(2, "0")}:00 · ${v} events`}
                        className="aspect-square rounded-[3px] border border-border/60"
                        style={{
                          backgroundColor: v
                            ? `color-mix(in srgb, var(--chart-1) ${Math.round(12 + (v / heatMax) * 88)}%, transparent)`
                            : "var(--subtle)",
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-lg border bg-card">
            <div className="border-b px-4 py-3">
              <h2 className="text-sm font-semibold">By department</h2>
              <p className="text-xs text-muted-foreground">
                Where card activity comes from
              </p>
            </div>
            {data.departments.length ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Department</TableHead>
                    <TableHead className="text-right">Scans</TableHead>
                    <TableHead className="text-right">Saves</TableHead>
                    <TableHead className="pr-4 text-right">Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.departments.map((d) => (
                    <TableRow key={d.name}>
                      <TableCell className="pl-4 text-[13px]">
                        {d.name}
                        <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">
                          {d.people} cards
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-[13px] tabular-nums">
                        {formatNumber(d.views)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-[13px] tabular-nums">
                        {formatNumber(d.saves)}
                      </TableCell>
                      <TableCell className="pr-4 text-right font-mono text-[13px] text-muted-foreground tabular-nums">
                        {pct(d.saveRate)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                No activity in this period.
              </p>
            )}
          </section>
        </div>

        <section className="rounded-lg border bg-card">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold">Cards</h2>
              <p className="text-xs text-muted-foreground">
                Every card with activity in the last {range} days
              </p>
            </div>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {data.employees.length} cards
            </span>
          </div>
          {data.employees.length ? (
            <Table containerClassName="max-h-[28rem] overflow-auto">
              <TableHeader className="sticky top-0 z-10 bg-subtle">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Employee</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-right">Scans</TableHead>
                  <TableHead className="text-right">Saves</TableHead>
                  <TableHead className="text-right">Rate</TableHead>
                  <TableHead className="text-right">QR</TableHead>
                  <TableHead className="text-right">NFC</TableHead>
                  <TableHead className="text-right">Link</TableHead>
                  <TableHead className="pr-4 text-right">Last</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.employees.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="py-1.5 pl-4">
                      <Link
                        href={`/dashboard/employees/${r.id}`}
                        className="text-[13px] font-medium hover:underline"
                      >
                        {r.name}
                      </Link>
                      <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                        {r.code}
                      </span>
                    </TableCell>
                    <TableCell className="py-1.5 text-[13px] text-ink-2">
                      {r.department ?? "—"}
                    </TableCell>
                    {[r.views, r.saves].map((v, i) => (
                      <TableCell
                        key={i}
                        className="py-1.5 text-right font-mono text-[13px] tabular-nums"
                      >
                        {formatNumber(v)}
                      </TableCell>
                    ))}
                    <TableCell className="py-1.5 text-right font-mono text-[13px] text-muted-foreground tabular-nums">
                      {pct(r.saveRate)}
                    </TableCell>
                    {[r.qr, r.nfc, r.link].map((v, i) => (
                      <TableCell
                        key={i}
                        className="py-1.5 text-right font-mono text-[13px] text-ink-2 tabular-nums"
                      >
                        {formatNumber(v)}
                      </TableCell>
                    ))}
                    <TableCell className="py-1.5 pr-4 text-right font-mono text-[11px] text-muted-foreground">
                      {r.lastAt ? relativeTime(r.lastAt, now) : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="px-4 py-12 text-center">
              <BarChart3Icon className="mx-auto size-5 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium">No card activity yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Share a card link or switch a QR code to Dynamic mode to start
                collecting scans.
              </p>
            </div>
          )}
        </section>
      </div>
    </>
  )
}

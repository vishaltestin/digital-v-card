import { prisma, type Db } from "@/lib/db"

export type TrendPoint = { date: string; views: number; saves: number }

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

export async function workspaceOverview(
  companyId: string,
  days = 30,
  db: Db = prisma
) {
  const since = new Date()
  since.setUTCHours(0, 0, 0, 0)
  since.setUTCDate(since.getUTCDate() - (days - 1))
  const prevSince = new Date(since)
  prevSince.setUTCDate(prevSince.getUTCDate() - days)

  const [
    totalEmployees,
    activeEmployees,
    departmentCount,
    scanTotals,
    events,
    prevEvents,
    departments,
    unassigned,
    deviceGroups,
    topGroups,
  ] = await Promise.all([
    db.employee.count({ where: { companyId } }),
    db.employee.count({ where: { companyId, isActive: true } }),
    db.department.count({ where: { companyId, archivedAt: null } }),
    db.scanEvent.groupBy({
      by: ["kind"],
      where: { companyId },
      _count: { _all: true },
    }),
    db.scanEvent.findMany({
      where: { companyId, createdAt: { gte: since } },
      select: { kind: true, createdAt: true },
    }),
    db.scanEvent.groupBy({
      by: ["kind"],
      where: { companyId, createdAt: { gte: prevSince, lt: since } },
      _count: { _all: true },
    }),
    db.department.findMany({
      where: { companyId, archivedAt: null },
      select: {
        id: true,
        name: true,
        code: true,
        _count: { select: { employees: { where: { isActive: true } } } },
      },
      orderBy: { name: "asc" },
    }),
    db.employee.count({
      where: { companyId, isActive: true, departmentId: null },
    }),
    db.scanEvent.groupBy({
      by: ["device"],
      where: { companyId, createdAt: { gte: since } },
      _count: { _all: true },
    }),
    db.scanEvent.groupBy({
      by: ["employeeId"],
      where: { companyId, createdAt: { gte: since } },
      _count: { _all: true },
      orderBy: { _count: { employeeId: "desc" } },
      take: 5,
    }),
  ])

  const trendMap = new Map<string, TrendPoint>()
  for (let i = 0; i < days; i++) {
    const d = new Date(since)
    d.setUTCDate(since.getUTCDate() + i)
    trendMap.set(dayKey(d), { date: dayKey(d), views: 0, saves: 0 })
  }
  let views30 = 0
  let saves30 = 0
  for (const e of events) {
    const point = trendMap.get(dayKey(e.createdAt))
    if (!point) continue
    if (e.kind === "VIEW") {
      point.views++
      views30++
    } else {
      point.saves++
      saves30++
    }
  }
  const total = (kind: "VIEW" | "SAVE") =>
    scanTotals.find((s) => s.kind === kind)?._count._all ?? 0
  const prev = (kind: "VIEW" | "SAVE") =>
    prevEvents.find((s) => s.kind === kind)?._count._all ?? 0

  const topEmployees = topGroups.length
    ? await db.employee.findMany({
        where: { companyId, id: { in: topGroups.map((g) => g.employeeId) } },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          designation: true,
        },
      })
    : []

  const headcount = departments.map((d) => ({
    name: d.name,
    code: d.code,
    employees: d._count.employees,
  }))
  if (unassigned > 0)
    headcount.push({ name: "Unassigned", code: "—", employees: unassigned })

  return {
    totals: {
      employees: totalEmployees,
      activeEmployees,
      departments: departmentCount,
      activeCards: activeEmployees,
      views: total("VIEW"),
      saves: total("SAVE"),
    },
    period: {
      days,
      views: views30,
      saves: saves30,
      prevViews: prev("VIEW"),
      prevSaves: prev("SAVE"),
    },
    trend: [...trendMap.values()],
    headcount,
    devices: deviceGroups.map((g) => ({
      device: g.device,
      count: g._count._all,
    })),
    top: topGroups.map((g) => {
      const emp = topEmployees.find((e) => e.id === g.employeeId)
      return {
        id: g.employeeId,
        name: emp ? `${emp.firstName} ${emp.lastName}` : "Removed employee",
        designation: emp?.designation ?? "",
        events: g._count._all,
      }
    }),
  }
}

export type WorkspaceOverview = Awaited<ReturnType<typeof workspaceOverview>>

export async function employeeScanStats(
  companyId: string,
  employeeId: string,
  db: Db = prisma
) {
  const [groups, channels] = await Promise.all([
    db.scanEvent.groupBy({
      by: ["kind"],
      where: { companyId, employeeId },
      _count: { _all: true },
    }),
    // Views only, so the three channels add up to the card scan total.
    db.scanEvent.groupBy({
      by: ["channel"],
      where: { companyId, employeeId, kind: "VIEW" },
      _count: { _all: true },
    }),
  ])
  const last = await db.scanEvent.findFirst({
    where: { companyId, employeeId },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  })
  return {
    views: groups.find((g) => g.kind === "VIEW")?._count._all ?? 0,
    saves: groups.find((g) => g.kind === "SAVE")?._count._all ?? 0,
    channels: {
      qr: channels.find((c) => c.channel === "QR")?._count._all ?? 0,
      nfc: channels.find((c) => c.channel === "NFC")?._count._all ?? 0,
      link: channels.find((c) => c.channel === "LINK")?._count._all ?? 0,
    },
    lastEventAt: last?.createdAt ?? null,
  }
}

// ─── Advanced analytics ─────────────────────────────────────────────────────

export const ANALYTICS_RANGES = [7, 30, 90] as const
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number]

export function parseRange(value: string | undefined): AnalyticsRange {
  const n = Number(value)
  return (ANALYTICS_RANGES as readonly number[]).includes(n)
    ? (n as AnalyticsRange)
    : 30
}

/** Time zone used for the day-of-week × hour heatmap. */
export function analyticsTimeZone() {
  return process.env.ANALYTICS_TZ || "Asia/Kolkata"
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const

export type EmployeeAnalyticsRow = {
  id: string
  name: string
  code: string
  department: string | null
  views: number
  saves: number
  qr: number
  nfc: number
  link: number
  saveRate: number
  lastAt: string | null
}

export async function advancedAnalytics(
  companyId: string,
  opts: { days: AnalyticsRange; departmentId?: string | null },
  db: Db = prisma
) {
  const { days } = opts
  const since = new Date()
  since.setUTCHours(0, 0, 0, 0)
  since.setUTCDate(since.getUTCDate() - (days - 1))
  const prevSince = new Date(since)
  prevSince.setUTCDate(prevSince.getUTCDate() - days)
  const employeeFilter = opts.departmentId
    ? { employee: { departmentId: opts.departmentId } }
    : {}

  const [events, prevGroups, employees, activeCards] = await Promise.all([
    db.scanEvent.findMany({
      where: { companyId, createdAt: { gte: since }, ...employeeFilter },
      select: {
        kind: true,
        channel: true,
        device: true,
        createdAt: true,
        employeeId: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    db.scanEvent.groupBy({
      by: ["kind"],
      where: {
        companyId,
        createdAt: { gte: prevSince, lt: since },
        ...employeeFilter,
      },
      _count: { _all: true },
    }),
    db.employee.findMany({
      where: {
        companyId,
        ...(opts.departmentId ? { departmentId: opts.departmentId } : {}),
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        employeeCode: true,
        isActive: true,
        department: { select: { id: true, name: true } },
      },
    }),
    db.employee.count({
      where: {
        companyId,
        isActive: true,
        ...(opts.departmentId ? { departmentId: opts.departmentId } : {}),
      },
    }),
  ])

  const trend = new Map<string, TrendPoint>()
  for (let i = 0; i < days; i++) {
    const d = new Date(since)
    d.setUTCDate(since.getUTCDate() + i)
    trend.set(dayKey(d), { date: dayKey(d), views: 0, saves: 0 })
  }
  const channels = {
    QR: { views: 0, saves: 0 },
    NFC: { views: 0, saves: 0 },
    LINK: { views: 0, saves: 0 },
  }
  const devices = { IOS: 0, ANDROID: 0, DESKTOP: 0, OTHER: 0 }
  const heat: number[][] = WEEKDAYS.map(() => Array<number>(24).fill(0))
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: analyticsTimeZone(),
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
  })
  const byEmployee = new Map<string, EmployeeAnalyticsRow>()
  const empIndex = new Map(employees.map((e) => [e.id, e]))
  const deptAgg = new Map<
    string,
    { name: string; views: number; saves: number; people: Set<string> }
  >()

  let views = 0
  let saves = 0
  for (const e of events) {
    const isView = e.kind === "VIEW"
    if (isView) views++
    else saves++
    const p = trend.get(dayKey(e.createdAt))
    if (p) {
      if (isView) p.views++
      else p.saves++
    }
    channels[e.channel][isView ? "views" : "saves"]++
    devices[e.device]++
    const parts = fmt.formatToParts(e.createdAt)
    const wd = WEEKDAYS.indexOf(
      (parts.find((x) => x.type === "weekday")?.value ??
        "Mon") as (typeof WEEKDAYS)[number]
    )
    const hr = Number(parts.find((x) => x.type === "hour")?.value ?? 0) % 24
    if (wd >= 0) heat[wd][hr]++

    const emp = empIndex.get(e.employeeId)
    let row = byEmployee.get(e.employeeId)
    if (!row) {
      row = {
        id: e.employeeId,
        name: emp ? `${emp.firstName} ${emp.lastName}` : "Removed employee",
        code: emp?.employeeCode ?? "—",
        department: emp?.department?.name ?? null,
        views: 0,
        saves: 0,
        qr: 0,
        nfc: 0,
        link: 0,
        saveRate: 0,
        lastAt: null,
      }
      byEmployee.set(e.employeeId, row)
    }
    if (isView) row.views++
    else row.saves++
    if (e.channel === "QR") row.qr++
    else if (e.channel === "NFC") row.nfc++
    else row.link++
    row.lastAt = e.createdAt.toISOString()

    const deptKey = emp?.department?.id ?? "none"
    let d = deptAgg.get(deptKey)
    if (!d) {
      d = {
        name: emp?.department?.name ?? "Unassigned",
        views: 0,
        saves: 0,
        people: new Set(),
      }
      deptAgg.set(deptKey, d)
    }
    if (isView) d.views++
    else d.saves++
    d.people.add(e.employeeId)
  }

  const rate = (s: number, v: number) => (v > 0 ? s / v : 0)
  const rows = [...byEmployee.values()]
    .map((r) => ({ ...r, saveRate: rate(r.saves, r.views) }))
    .sort((a, b) => b.views + b.saves - (a.views + a.saves))
  const prev = (kind: "VIEW" | "SAVE") =>
    prevGroups.find((g) => g.kind === kind)?._count._all ?? 0

  return {
    days,
    since: since.toISOString(),
    timeZone: analyticsTimeZone(),
    totals: {
      views,
      saves,
      saveRate: rate(saves, views),
      nfc: channels.NFC.views + channels.NFC.saves,
      // Active cards with at least one view or save in the range.
      cardsReached: employees.filter((e) => e.isActive && byEmployee.has(e.id))
        .length,
      activeCards,
      prevViews: prev("VIEW"),
      prevSaves: prev("SAVE"),
    },
    trend: [...trend.values()],
    channels: (["QR", "NFC", "LINK"] as const).map((key) => ({
      key,
      ...channels[key],
    })),
    devices: (["IOS", "ANDROID", "DESKTOP", "OTHER"] as const).map((key) => ({
      key,
      count: devices[key],
    })),
    heatmap: { days: [...WEEKDAYS], cells: heat },
    departments: [...deptAgg.values()]
      .map((d) => ({
        name: d.name,
        views: d.views,
        saves: d.saves,
        people: d.people.size,
        saveRate: rate(d.saves, d.views),
      }))
      .sort((a, b) => b.views - a.views),
    employees: rows,
  }
}

export type AdvancedAnalytics = Awaited<ReturnType<typeof advancedAnalytics>>

export function analyticsToCsv(data: AdvancedAnalytics): string {
  const header = [
    "employeeCode",
    "name",
    "department",
    "scans",
    "saves",
    "saveRatePct",
    "qr",
    "nfc",
    "link",
    "lastActivity",
  ]
  const esc = (v: string | number | null) => {
    const s = v === null ? "" : String(v)
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
  }
  const lines = data.employees.map((r) =>
    [
      r.code,
      r.name,
      r.department,
      r.views,
      r.saves,
      Math.round(r.saveRate * 1000) / 10,
      r.qr,
      r.nfc,
      r.link,
      r.lastAt,
    ]
      .map(esc)
      .join(",")
  )
  return [header.join(","), ...lines].join("\r\n") + "\r\n"
}

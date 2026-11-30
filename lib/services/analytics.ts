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
  const groups = await db.scanEvent.groupBy({
    by: ["kind"],
    where: { companyId, employeeId },
    _count: { _all: true },
  })
  const last = await db.scanEvent.findFirst({
    where: { companyId, employeeId },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  })
  return {
    views: groups.find((g) => g.kind === "VIEW")?._count._all ?? 0,
    saves: groups.find((g) => g.kind === "SAVE")?._count._all ?? 0,
    lastEventAt: last?.createdAt ?? null,
  }
}

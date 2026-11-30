import { cookies } from "next/headers"

import { AppSidebar } from "@/components/dashboard/app-sidebar"
import { CommandMenu } from "@/components/dashboard/command-menu"
import {
  NotificationBell,
  TopbarBreadcrumb,
  UserMenu,
  type Notice,
} from "@/components/dashboard/topbar"
import { ThemeToggle } from "@/components/theme-toggle"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { prisma } from "@/lib/db"
import { humanizeAction, relativeTime } from "@/lib/format"
import { ROLE_LABELS } from "@/lib/rbac"
import { requireWorkspace } from "@/lib/session"

const DEVICE = {
  IOS: "iPhone",
  ANDROID: "Android",
  DESKTOP: "Desktop",
  OTHER: "Other device",
} as const

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const ws = await requireWorkspace()
  const store = await cookies()
  const defaultOpen = store.get("sidebar_state")?.value !== "false"
  const canAudit = ws.can("audit:read")
  const now = new Date()
  const since = new Date(now.getTime() - 7 * 24 * 3600 * 1000)

  const [employees, departments, scans, audits] = await Promise.all([
    prisma.employee.count({ where: { companyId: ws.company.id } }),
    prisma.department.count({
      where: { companyId: ws.company.id, archivedAt: null },
    }),
    prisma.scanEvent.findMany({
      where: { companyId: ws.company.id, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        kind: true,
        device: true,
        createdAt: true,
        employee: { select: { id: true, firstName: true, lastName: true } },
      },
    }),
    canAudit
      ? prisma.auditLog.findMany({
          where: { companyId: ws.company.id, createdAt: { gte: since } },
          orderBy: { createdAt: "desc" },
          take: 6,
          select: {
            id: true,
            action: true,
            createdAt: true,
            actor: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
  ])

  const notices: Notice[] = [
    ...scans.map((s) => ({
      id: `scan-${s.id}`,
      kind: s.kind === "SAVE" ? ("save" as const) : ("view" as const),
      title:
        s.kind === "SAVE"
          ? `${s.employee.firstName} ${s.employee.lastName}'s contact saved`
          : `${s.employee.firstName} ${s.employee.lastName}'s card scanned`,
      detail: DEVICE[s.device],
      href: `/dashboard/employees/${s.employee.id}`,
      at: s.createdAt.toISOString(),
      ago: relativeTime(s.createdAt, now),
    })),
    ...audits.map((a) => ({
      id: `audit-${a.id}`,
      kind: "audit" as const,
      title: humanizeAction(a.action),
      detail: a.actor?.name ?? "System",
      href: null,
      at: a.createdAt.toISOString(),
      ago: relativeTime(a.createdAt, now),
    })),
  ]
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 10)

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        company={{
          id: ws.company.id,
          name: ws.company.name,
          logoData: ws.company.logoData,
        }}
        role={ws.role}
        memberships={ws.memberships}
        user={{ name: ws.user.name, email: ws.user.email }}
        counts={{ employees, departments }}
      />
      <SidebarInset className="min-w-0">
        <header className="no-print sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b bg-background px-3 sm:px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mx-1 self-center data-[orientation=vertical]:h-4"
          />
          <div className="min-w-0 flex-1">
            <TopbarBreadcrumb company={ws.company.name} />
          </div>
          <CommandMenu
            canWrite={ws.can("employee:write")}
            isAdmin={ws.role === "ADMIN"}
          />
          <div className="flex items-center gap-0.5">
            <NotificationBell notices={notices} canAudit={canAudit} />
            <ThemeToggle />
          </div>
          <Separator
            orientation="vertical"
            className="mx-1 hidden self-center data-[orientation=vertical]:h-4 sm:block"
          />
          <UserMenu
            user={{ name: ws.user.name, email: ws.user.email }}
            roleLabel={ROLE_LABELS[ws.role]}
          />
        </header>
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}

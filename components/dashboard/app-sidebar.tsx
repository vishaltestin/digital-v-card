"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTransition } from "react"
import {
  BarChart3Icon,
  BuildingIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  LayoutGridIcon,
  LogOutIcon,
  PlusIcon,
  PrinterIcon,
  ScrollTextIcon,
  SettingsIcon,
  UsersIcon,
} from "lucide-react"
import { toast } from "sonner"

import { signOutAction, switchCompanyAction } from "@/app/actions/session"
import { BrandMark, BrandWordmark } from "@/components/brand"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { ROLE_LABELS, type Role } from "@/lib/rbac"

type Props = {
  company: { id: string; name: string; logoData: string | null }
  role: Role
  memberships: Array<{
    companyId: string
    name: string
    logoData: string | null
    role: Role
  }>
  user: { name: string; email: string }
  counts: { employees: number; departments: number }
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

function CompanyBadge({
  name,
  logoData,
}: {
  name: string
  logoData: string | null
}) {
  return (
    <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-background">
      {logoData ? (
        // eslint-disable-next-line @next/next/no-img-element -- stored data URL
        <img src={logoData} alt="" className="size-full object-contain" />
      ) : (
        <span className="text-[11px] font-semibold">{initials(name)}</span>
      )}
    </div>
  )
}

export function AppSidebar({
  company,
  role,
  memberships,
  user,
  counts,
}: Props) {
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()

  const main = [
    {
      href: "/dashboard",
      label: "Overview",
      icon: LayoutGridIcon,
      exact: true,
    },
    {
      href: "/dashboard/departments",
      label: "Departments",
      icon: BuildingIcon,
      count: counts.departments,
    },
    {
      href: "/dashboard/employees",
      label: "Employees",
      icon: UsersIcon,
      count: counts.employees,
    },
    { href: "/dashboard/qr", label: "QR & Print", icon: PrinterIcon },
    { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3Icon },
  ]
  const workspace = [
    { href: "/dashboard/settings", label: "Settings", icon: SettingsIcon },
    ...(role === "ADMIN"
      ? [{ href: "/dashboard/audit", label: "Audit log", icon: ScrollTextIcon }]
      : []),
  ]
  const isActive = (href: string, exact?: boolean) =>
    exact
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`)

  function switchTo(companyId: string) {
    if (companyId === company.id) return
    startTransition(async () => {
      const result = await switchCompanyAction(companyId)
      if (result && !result.ok) toast.error(result.error)
    })
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-3">
        <Link
          href="/dashboard"
          aria-label="Digital Fueled dashboard"
          className="flex h-8 items-center gap-2 rounded-md px-2 outline-none group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <BrandMark className="size-6" />
          <BrandWordmark className="text-sm group-data-[collapsible=icon]:hidden" />
        </Link>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  disabled={pending}
                  className="border bg-background group-data-[collapsible=icon]:border-0 data-[state=open]:bg-sidebar-accent"
                >
                  <CompanyBadge
                    name={company.name}
                    logoData={company.logoData}
                  />
                  <div className="grid flex-1 text-left leading-tight">
                    <span className="truncate text-sm font-medium">
                      {company.name}
                    </span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {ROLE_LABELS[role]}
                    </span>
                  </div>
                  <ChevronsUpDownIcon className="ml-auto size-4 text-muted-foreground" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Workspaces
                </DropdownMenuLabel>
                <DropdownMenuGroup>
                  {memberships.map((m) => (
                    <DropdownMenuItem
                      key={m.companyId}
                      onSelect={() => switchTo(m.companyId)}
                    >
                      <CompanyBadge name={m.name} logoData={m.logoData} />
                      <div className="grid flex-1 leading-tight">
                        <span className="truncate">{m.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {ROLE_LABELS[m.role]}
                        </span>
                      </div>
                      {m.companyId === company.id ? (
                        <CheckIcon className="size-4" />
                      ) : null}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/onboarding">
                    <PlusIcon />
                    Create another workspace
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Portal</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {main.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.href, item.exact)}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {typeof item.count === "number" ? (
                    <SidebarMenuBadge className="font-mono tabular-nums">
                      {item.count}
                    </SidebarMenuBadge>
                  ) : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {workspace.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.href)}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      <item.icon />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t">
        <div className="grid grid-cols-2 divide-x rounded-md border bg-background text-center group-data-[collapsible=icon]:hidden">
          <div className="px-2 py-1.5">
            <p className="text-[10px] tracking-[0.06em] text-muted-foreground uppercase">
              People
            </p>
            <p className="font-mono text-[13px] font-medium tabular-nums">
              {counts.employees}
            </p>
          </div>
          <div className="px-2 py-1.5">
            <p className="text-[10px] tracking-[0.06em] text-muted-foreground uppercase">
              Depts
            </p>
            <p className="font-mono text-[13px] font-medium tabular-nums">
              {counts.departments}
            </p>
          </div>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="h-10 data-[state=open]:bg-sidebar-accent"
                >
                  <Avatar className="size-7 rounded-md">
                    <AvatarFallback className="rounded-md bg-brand-subtle text-[11px] font-semibold text-brand">
                      {initials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left leading-tight">
                    <span className="truncate text-[13px] font-medium">
                      {user.name}
                    </span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {user.email}
                    </span>
                  </div>
                  <ChevronsUpDownIcon className="ml-auto size-4 text-muted-foreground" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" side="top" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex items-center gap-2">
                    <BrandMark className="size-4" />
                    <span className="text-xs text-muted-foreground">
                      Signed in as {user.email}
                    </span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/">Public site</Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => {
                    startTransition(async () => {
                      await signOutAction()
                    })
                  }}
                >
                  <LogOutIcon />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

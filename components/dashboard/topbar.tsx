"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Fragment, useSyncExternalStore, useTransition } from "react"
import {
  BellIcon,
  DownloadIcon,
  ExternalLinkIcon,
  LogOutIcon,
  ScanLineIcon,
  ScrollTextIcon,
  SettingsIcon,
} from "lucide-react"

import { signOutAction } from "@/app/actions/session"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

const SEGMENT_LABELS: Record<string, string> = {
  employees: "Employees",
  departments: "Departments",
  qr: "QR & Print",
  settings: "Settings",
  audit: "Audit log",
  analytics: "Analytics",
}

/** Route-derived breadcrumb for the sticky top bar. */
export function TopbarBreadcrumb({ company }: { company: string }) {
  const pathname = usePathname()
  const parts = pathname.split("/").filter(Boolean).slice(1)
  const crumbs: Array<{ label: string; href?: string }> = [
    { label: company, href: "/dashboard" },
  ]
  if (parts.length === 0) crumbs.push({ label: "Overview" })
  parts.forEach((seg, i) => {
    const href = `/dashboard/${parts.slice(0, i + 1).join("/")}`
    crumbs.push({
      label:
        SEGMENT_LABELS[seg] ?? (parts[0] === "employees" ? "Profile" : seg),
      href,
    })
  })

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap text-[13px]">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1
          return (
            <Fragment key={`${c.label}-${i}`}>
              {i > 0 ? (
                <BreadcrumbSeparator
                  className={cn(i === 1 && "hidden sm:block")}
                />
              ) : null}
              <BreadcrumbItem
                className={cn("min-w-0", !last && i === 0 && "hidden sm:flex")}
              >
                {!last && c.href ? (
                  <BreadcrumbLink asChild>
                    <Link href={c.href} className="truncate">
                      {c.label}
                    </Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="truncate font-medium">
                    {c.label}
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

export type Notice = {
  id: string
  kind: "view" | "save" | "audit"
  title: string
  detail: string
  href: string | null
  at: string
  ago: string
}

const SEEN_KEY = "df:notifications-seen"
const SEEN_EVENT = "df:notifications-seen"

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb)
  window.addEventListener(SEEN_EVENT, cb)
  return () => {
    window.removeEventListener("storage", cb)
    window.removeEventListener(SEEN_EVENT, cb)
  }
}

function readSeen() {
  try {
    return window.localStorage.getItem(SEEN_KEY) ?? ""
  } catch {
    return ""
  }
}

/** Bell with recent scans, saves and (for admins) audit events. */
export function NotificationBell({
  notices,
  canAudit,
}: {
  notices: Notice[]
  canAudit: boolean
}) {
  const seen = useSyncExternalStore(subscribe, readSeen, () => "∞")
  const newest = notices[0]?.at ?? ""
  const unread = notices.filter((n) => n.at > seen).length
  const showDot = seen !== "∞" && unread > 0

  function markSeen() {
    try {
      window.localStorage.setItem(SEEN_KEY, newest || new Date().toISOString())
      window.dispatchEvent(new Event(SEEN_EVENT))
    } catch {
      /* storage disabled: dot simply stays */
    }
  }

  return (
    <Popover
      onOpenChange={(open) => {
        if (!open) markSeen()
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={
            showDot ? `Notifications, ${unread} new` : "Notifications"
          }
          className="relative"
        >
          <BellIcon />
          {showDot ? (
            <span className="absolute top-1 right-1 size-1.5 rounded-full bg-brand ring-2 ring-background" />
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-0 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-[13px] font-semibold">Activity</p>
          {showDot ? (
            <button
              type="button"
              onClick={markSeen}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Mark all read
            </button>
          ) : (
            <span className="font-mono text-[11px] text-muted-foreground">
              Last 7 days
            </span>
          )}
        </div>
        {notices.length ? (
          <ul className="max-h-80 divide-y overflow-y-auto">
            {notices.map((n) => {
              const Icon =
                n.kind === "audit"
                  ? ScrollTextIcon
                  : n.kind === "save"
                    ? DownloadIcon
                    : ScanLineIcon
              const isNew = seen !== "∞" && n.at > seen
              const body = (
                <>
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border bg-subtle text-muted-foreground">
                    <Icon className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[13px]">
                      <span className="truncate">{n.title}</span>
                      {isNew ? (
                        <span className="size-1.5 shrink-0 rounded-full bg-brand" />
                      ) : null}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {n.detail}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {n.ago}
                  </span>
                </>
              )
              return (
                <li key={n.id}>
                  {n.href ? (
                    <Link
                      href={n.href}
                      className="flex gap-2.5 px-3 py-2 hover:bg-subtle"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className="flex gap-2.5 px-3 py-2">{body}</div>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="px-4 py-8 text-center">
            <BellIcon className="mx-auto size-5 text-muted-foreground" />
            <p className="mt-2 text-[13px] font-medium">Nothing new</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Card scans and contact saves will show up here.
            </p>
          </div>
        )}
        {canAudit ? (
          <div className="border-t p-1">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="w-full justify-center text-xs"
            >
              <Link href="/dashboard/audit">Open audit log</Link>
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export function UserMenu({
  user,
  roleLabel,
}: {
  user: { name: string; email: string }
  roleLabel: string
}) {
  const [, startTransition] = useTransition()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <Avatar className="size-7">
            <AvatarFallback className="bg-brand-subtle text-[11px] font-semibold text-brand">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-[13px] font-medium text-foreground">
            {user.name}
          </p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{roleLabel}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/dashboard/settings">
              <SettingsIcon />
              Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/">
              <ExternalLinkIcon />
              Public site
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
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
  )
}

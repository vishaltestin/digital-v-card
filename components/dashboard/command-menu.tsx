"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  BarChart3Icon,
  BuildingIcon,
  LayoutGridIcon,
  PlusIcon,
  PrinterIcon,
  ScrollTextIcon,
  SearchIcon,
  SettingsIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react"

import { searchAction } from "@/app/dashboard/actions"
import { Button } from "@/components/ui/button"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"
import { Command } from "@/components/ui/command"

type Results = Awaited<ReturnType<typeof searchAction>>

export function CommandMenu({
  canWrite,
  isAdmin,
}: {
  canWrite: boolean
  isAdmin: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Results>({
    employees: [],
    departments: [],
  })
  const [, startTransition] = useTransition()

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function onQueryChange(value: string) {
    setQuery(value)
    if (value.trim().length < 2) {
      setResults({ employees: [], departments: [] })
      return
    }
    startTransition(async () => {
      const r = await searchAction(value)
      setResults(r)
    })
  }

  function go(href: string) {
    setOpen(false)
    setQuery("")
    setResults({ employees: [], departments: [] })
    router.push(href)
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-label="Search people and pages"
        className="size-7 justify-center gap-2 bg-subtle px-0 font-normal text-muted-foreground sm:w-56 sm:justify-start sm:px-2 lg:w-64"
        onClick={() => setOpen(true)}
      >
        <SearchIcon data-icon="inline-start" />
        <span className="hidden text-[13px] sm:inline">
          Search people, pages…
        </span>
        <kbd className="ml-auto hidden rounded border bg-background px-1.5 font-mono text-[10px] sm:inline">
          ⌘K
        </kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Search"
        description="Search employees, departments and pages"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search by name, email, code…"
            value={query}
            onValueChange={onQueryChange}
          />
          <CommandList>
            <CommandEmpty>No matches.</CommandEmpty>
            {results.employees.length > 0 ? (
              <CommandGroup heading="Employees">
                {results.employees.map((e) => (
                  <CommandItem
                    key={e.id}
                    value={`emp-${e.id}`}
                    onSelect={() => go(`/dashboard/employees/${e.id}`)}
                  >
                    <UserIcon />
                    <span>
                      {e.firstName} {e.lastName}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {e.designation}
                    </span>
                    <CommandShortcut className="font-mono">
                      {e.employeeCode}
                    </CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {results.departments.length > 0 ? (
              <CommandGroup heading="Departments">
                {results.departments.map((d) => (
                  <CommandItem
                    key={d.id}
                    value={`dept-${d.id}`}
                    onSelect={() =>
                      go(`/dashboard/employees?department=${d.id}`)
                    }
                  >
                    <BuildingIcon />
                    <span>{d.name}</span>
                    <CommandShortcut className="font-mono">
                      {d.code}
                    </CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {query.trim().length < 2 ? (
              <>
                <CommandGroup heading="Go to">
                  <CommandItem
                    value="overview"
                    onSelect={() => go("/dashboard")}
                  >
                    <LayoutGridIcon />
                    Overview
                  </CommandItem>
                  <CommandItem
                    value="departments"
                    onSelect={() => go("/dashboard/departments")}
                  >
                    <BuildingIcon />
                    Departments
                  </CommandItem>
                  <CommandItem
                    value="employees"
                    onSelect={() => go("/dashboard/employees")}
                  >
                    <UsersIcon />
                    Employees
                  </CommandItem>
                  <CommandItem value="qr" onSelect={() => go("/dashboard/qr")}>
                    <PrinterIcon />
                    QR &amp; Print center
                  </CommandItem>
                  <CommandItem
                    value="analytics"
                    onSelect={() => go("/dashboard/analytics")}
                  >
                    <BarChart3Icon />
                    Card analytics
                  </CommandItem>
                  <CommandItem
                    value="custom domain"
                    onSelect={() => go("/dashboard/settings?tab=domain")}
                  >
                    <SettingsIcon />
                    Custom domain
                  </CommandItem>
                  <CommandItem
                    value="settings"
                    onSelect={() => go("/dashboard/settings")}
                  >
                    <SettingsIcon />
                    Company settings
                  </CommandItem>
                  {isAdmin ? (
                    <CommandItem
                      value="audit"
                      onSelect={() => go("/dashboard/audit")}
                    >
                      <ScrollTextIcon />
                      Audit log
                    </CommandItem>
                  ) : null}
                </CommandGroup>
                {canWrite ? (
                  <>
                    <CommandSeparator />
                    <CommandGroup heading="Actions">
                      <CommandItem
                        value="new-employee"
                        onSelect={() => go("/dashboard/employees?new=1")}
                      >
                        <PlusIcon />
                        Add employee
                      </CommandItem>
                      <CommandItem
                        value="new-department"
                        onSelect={() => go("/dashboard/departments?new=1")}
                      >
                        <PlusIcon />
                        Add department
                      </CommandItem>
                    </CommandGroup>
                  </>
                ) : null}
              </>
            ) : null}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}

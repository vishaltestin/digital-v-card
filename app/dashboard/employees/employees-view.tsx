"use client"

import { useMemo, useState, useTransition } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table"
import {
  ContactIcon,
  DownloadIcon,
  FileUpIcon,
  Loader2Icon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  PowerOffIcon,
  QrCodeIcon,
  SearchIcon,
  Trash2Icon,
  UserIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { DataTable } from "@/components/dashboard/data-table"
import {
  EmployeeSheet,
  type EditableEmployee,
} from "@/components/employees/employee-sheet"
import { ImportDialog } from "@/components/employees/import-dialog"
import { QrDialog } from "@/components/qr/qr-dialog"
import type { StudioCompany, StudioEmployee } from "@/components/qr/qr-studio"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { composePhone } from "@/lib/vcard"

import { deleteEmployeeAction, setEmployeesActiveAction } from "./actions"

export type EmployeeRow = EditableEmployee &
  StudioEmployee & {
    department: { id: string; name: string; code: string } | null
  }

type Status = "all" | "active" | "inactive"

type Meta = {
  canWrite: boolean
  onQr: (e: EmployeeRow) => void
  onEdit: (e: EmployeeRow) => void
  onToggle: (e: EmployeeRow) => void
  onDelete: (e: EmployeeRow) => void
}

function initials(e: { firstName: string; lastName: string }) {
  return `${e.firstName[0] ?? ""}${e.lastName[0] ?? ""}`.toUpperCase()
}

const columns: ColumnDef<EmployeeRow>[] = [
  {
    id: "select",
    size: 36,
    enableSorting: false,
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all on page"
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(v) => table.toggleAllPageRowsSelected(Boolean(v))}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Select ${row.original.firstName}`}
        checked={row.getIsSelected()}
        onCheckedChange={(v) => row.toggleSelected(Boolean(v))}
      />
    ),
  },
  {
    id: "name",
    accessorFn: (e) => `${e.firstName} ${e.lastName}`,
    header: "Employee",
    cell: ({ row }) => {
      const e = row.original
      return (
        <Link
          href={`/dashboard/employees/${e.id}`}
          className="flex min-w-0 items-center gap-3"
        >
          <Avatar className="size-8">
            {e.avatarData ? <AvatarImage src={e.avatarData} alt="" /> : null}
            <AvatarFallback className="text-[11px]">
              {initials(e)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-medium hover:underline">
              {e.firstName} {e.lastName}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {e.workEmail}
            </p>
          </div>
        </Link>
      )
    },
  },
  {
    accessorKey: "employeeCode",
    header: "Code",
    cell: ({ row }) => (
      <span className="font-mono text-xs">{row.original.employeeCode}</span>
    ),
  },
  {
    id: "department",
    accessorFn: (e) => e.department?.name ?? "",
    header: "Department",
    cell: ({ row }) =>
      row.original.department ? (
        <span>{row.original.department.name}</span>
      ) : (
        <span className="text-muted-foreground">Unassigned</span>
      ),
  },
  {
    accessorKey: "designation",
    header: "Designation",
    cell: ({ row }) => (
      <span className="block max-w-48 truncate">
        {row.original.designation}
      </span>
    ),
  },
  {
    id: "mobile",
    enableSorting: false,
    header: "Mobile",
    cell: ({ row }) => {
      const phone = composePhone(
        row.original.mobileCountryCode,
        row.original.mobileNumber
      )
      return phone ? (
        <span className="font-mono text-xs">{phone}</span>
      ) : (
        <span className="text-muted-foreground">—</span>
      )
    },
  },
  {
    accessorKey: "isActive",
    header: "Status",
    cell: ({ row }) =>
      row.original.isActive ? (
        <Badge variant="success" className="gap-1.5">
          <span className="size-1.5 rounded-full bg-success" />
          Active
        </Badge>
      ) : (
        <Badge variant="neutral" className="gap-1.5">
          <span className="size-1.5 rounded-full bg-muted-foreground" />
          Inactive
        </Badge>
      ),
  },
  {
    id: "actions",
    size: 88,
    enableSorting: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row, table }) => {
      const meta = table.options.meta as Meta
      const e = row.original
      return (
        <div className="flex items-center justify-end gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`QR code for ${e.firstName}`}
                onClick={() => meta.onQr(e)}
              >
                <QrCodeIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>QR preview &amp; downloads</TooltipContent>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Actions for ${e.firstName}`}
              >
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/employees/${e.id}`}>
                  <UserIcon />
                  View profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => meta.onQr(e)}>
                <QrCodeIcon />
                QR studio
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={`/api/employees/${e.id}/vcard`} download>
                  <ContactIcon />
                  Download .vcf
                </a>
              </DropdownMenuItem>
              {meta.canWrite ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => meta.onEdit(e)}>
                    <PencilIcon />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => meta.onToggle(e)}>
                    {e.isActive ? <PowerOffIcon /> : <PowerIcon />}
                    {e.isActive ? "Deactivate" : "Activate"}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => meta.onDelete(e)}
                  >
                    <Trash2Icon />
                    Delete
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )
    },
  },
]

export function EmployeesView({
  employees,
  departments,
  locations,
  defaultLocationId,
  company,
  baseUrl,
  permissions,
  initial,
}: {
  employees: EmployeeRow[]
  departments: Array<{ id: string; name: string; code: string }>
  locations: Array<{ id: string; name: string }>
  defaultLocationId: string
  company: StudioCompany
  baseUrl: string
  permissions: { write: boolean; import: boolean; export: boolean }
  initial: { department: string; status: Status; q: string; openNew: boolean }
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [department, setDepartment] = useState(initial.department)
  const [status, setStatus] = useState<Status>(initial.status)
  const [globalFilter, setGlobalFilter] = useState(initial.q)
  const [sorting, setSorting] = useState<SortingState>([
    { id: "name", desc: false },
  ])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [sheetOpen, setSheetOpen] = useState(
    initial.openNew && permissions.write
  )
  const [editing, setEditing] = useState<EmployeeRow | null>(null)
  const [qrFor, setQrFor] = useState<EmployeeRow | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [deleting, setDeleting] = useState<EmployeeRow | null>(null)
  const [pending, startTransition] = useTransition()

  const data = useMemo(
    () =>
      employees.filter((e) => {
        if (status === "active" && !e.isActive) return false
        if (status === "inactive" && e.isActive) return false
        if (department === "none") return e.departmentId === null
        if (department !== "all" && e.departmentId !== department) return false
        return true
      }),
    [employees, status, department]
  )

  function toggleActive(ids: string[], active: boolean) {
    startTransition(async () => {
      const result = await setEmployeesActiveAction(ids, active)
      if (result.ok) {
        toast.success(result.message)
        setRowSelection({})
        router.refresh()
      } else toast.error(result.error)
    })
  }

  function remove(e: EmployeeRow) {
    startTransition(async () => {
      const result = await deleteEmployeeAction(e.id)
      if (result.ok) {
        toast.success(result.message)
        setDeleting(null)
        router.refresh()
      } else toast.error(result.error)
    })
  }

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table returns non-memoizable functions by design
  const table = useReactTable({
    data,
    columns,
    getRowId: (row) => row.id,
    state: { sorting, globalFilter, rowSelection },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    enableRowSelection: true,
    globalFilterFn: (row, _id, value: string) => {
      const q = value.toLowerCase().trim()
      if (!q) return true
      const e = row.original
      return [
        e.firstName,
        e.lastName,
        `${e.firstName} ${e.lastName}`,
        e.workEmail,
        e.employeeCode,
        e.designation,
        e.mobileNumber ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 25 } },
    meta: {
      canWrite: permissions.write,
      onQr: (e) => setQrFor(e),
      onEdit: (e) => {
        setEditing(e)
        setSheetOpen(true)
      },
      onToggle: (e) => toggleActive([e.id], !e.isActive),
      onDelete: (e) => setDeleting(e),
    } satisfies Meta,
  })

  const selectedIds = Object.keys(rowSelection).filter((k) => rowSelection[k])
  const exportParams = new URLSearchParams()
  if (department !== "all") exportParams.set("department", department)
  if (status !== "all") exportParams.set("status", status)
  if (globalFilter.trim()) exportParams.set("q", globalFilter.trim())

  const counts = {
    all: employees.length,
    active: employees.filter((e) => e.isActive).length,
    inactive: employees.filter((e) => !e.isActive).length,
  }

  function closeSheet(open: boolean) {
    setSheetOpen(open)
    if (!open) {
      setEditing(null)
      if (initial.openNew) router.replace(pathname)
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search name, email, code…"
              className="w-full pl-8 sm:w-64"
              aria-label="Search employees"
            />
          </div>
          <Select value={department} onValueChange={setDepartment}>
            <SelectTrigger
              className="w-full sm:w-48"
              aria-label="Filter by department"
            >
              <SelectValue placeholder="All departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              <SelectItem value="none">Unassigned</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Tabs value={status} onValueChange={(v) => setStatus(v as Status)}>
            <TabsList>
              {(["all", "active", "inactive"] as const).map((s) => (
                <TabsTrigger key={s} value={s} className="capitalize">
                  {s}
                  <span className="ml-1 font-mono text-xs text-muted-foreground tabular-nums">
                    {counts[s]}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {permissions.export ? (
            <Button asChild variant="outline" size="sm">
              <a
                href={`/api/employees/export?${exportParams.toString()}`}
                download
              >
                <DownloadIcon data-icon="inline-start" />
                Export CSV
              </a>
            </Button>
          ) : null}
          {permissions.import ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setImportOpen(true)}
            >
              <FileUpIcon data-icon="inline-start" />
              Import CSV
            </Button>
          ) : null}
          {permissions.write ? (
            <Button
              size="sm"
              onClick={() => {
                setEditing(null)
                setSheetOpen(true)
              }}
            >
              <PlusIcon data-icon="inline-start" />
              Add employee
            </Button>
          ) : null}
        </div>
      </div>

      {selectedIds.length > 0 && permissions.write ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-subtle px-3 py-2 text-sm">
          <span className="font-mono tabular-nums">
            {selectedIds.length} selected
          </span>
          <span className="text-muted-foreground">·</span>
          <Button
            size="xs"
            variant="outline"
            disabled={pending}
            onClick={() => toggleActive(selectedIds, true)}
          >
            <PowerIcon data-icon="inline-start" />
            Activate
          </Button>
          <Button
            size="xs"
            variant="outline"
            disabled={pending}
            onClick={() => toggleActive(selectedIds, false)}
          >
            <PowerOffIcon data-icon="inline-start" />
            Deactivate
          </Button>
          {pending ? (
            <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
          ) : null}
          <Button
            size="xs"
            variant="ghost"
            className="ml-auto"
            onClick={() => setRowSelection({})}
          >
            <XIcon data-icon="inline-start" />
            Clear
          </Button>
        </div>
      ) : null}

      <DataTable
        table={table}
        onRowClick={(e) => router.push(`/dashboard/employees/${e.id}`)}
        empty={
          <div className="grid justify-items-center gap-2 text-sm text-muted-foreground">
            {employees.length === 0
              ? "No employees yet. Add someone or import a CSV to generate QR cards."
              : "No employees match these filters."}
            {employees.length === 0 && permissions.write ? (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setImportOpen(true)}
                >
                  Import CSV
                </Button>
                <Button size="sm" onClick={() => setSheetOpen(true)}>
                  Add employee
                </Button>
              </div>
            ) : null}
          </div>
        }
      />

      {permissions.write ? (
        <EmployeeSheet
          key={`${editing?.id ?? "new"}-${sheetOpen ? "open" : "closed"}`}
          open={sheetOpen}
          onOpenChange={closeSheet}
          employee={editing}
          departments={departments}
          locations={locations}
          defaults={{
            departmentId:
              department !== "all" && department !== "none" ? department : "",
            officeLocationId: defaultLocationId,
          }}
          onSaved={() => router.refresh()}
        />
      ) : null}

      {permissions.import ? (
        <ImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          onImported={() => router.refresh()}
        />
      ) : null}

      <QrDialog
        employee={qrFor}
        company={company}
        baseUrl={baseUrl}
        onOpenChange={(o) => !o && setQrFor(null)}
      />

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleting?.firstName} {deleting?.lastName}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Their profile, scan history and public card (
              {deleting ? `/c/${deleting.cardSlug}` : ""}) are removed for good.
              To keep history, deactivate them instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(ev) => {
                ev.preventDefault()
                if (deleting) remove(deleting)
              }}
            >
              {pending ? <Loader2Icon className="animate-spin" /> : null}
              Delete employee
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

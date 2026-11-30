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
  type SortingState,
} from "@tanstack/react-table"
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  Loader2Icon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  UsersIcon,
} from "lucide-react"
import { toast } from "sonner"

import { DataTable } from "@/components/dashboard/data-table"
import {
  PersonCombobox,
  type PersonOption,
} from "@/components/forms/person-combobox"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useZodForm } from "@/hooks/use-zod-form"
import { formatDate } from "@/lib/format"
import { departmentSchema, type DepartmentInput } from "@/lib/validation/people"

import { saveDepartmentAction, setDepartmentArchivedAction } from "./actions"

export type DepartmentItem = {
  id: string
  name: string
  code: string
  description: string | null
  archivedAt: string | null
  createdAt: string
  activeEmployees: number
  head: {
    id: string
    firstName: string
    lastName: string
    designation: string
  } | null
}

type StatusFilter = "active" | "archived" | "all"

type DepartmentTableMeta = {
  canWrite: boolean
  onEdit: (d: DepartmentItem) => void
  onArchive: (d: DepartmentItem) => void
  onRestore: (d: DepartmentItem) => void
}

const columns: ColumnDef<DepartmentItem>[] = [
  {
    accessorKey: "name",
    header: "Department",
    cell: ({ row }) => (
      <div className="max-w-sm min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium">{row.original.name}</span>
          {row.original.archivedAt ? (
            <Badge variant="warning">Archived</Badge>
          ) : null}
        </div>
        {row.original.description ? (
          <p className="truncate text-xs text-muted-foreground">
            {row.original.description}
          </p>
        ) : null}
      </div>
    ),
  },
  {
    accessorKey: "code",
    header: "Code",
    cell: ({ row }) => (
      <span className="font-mono text-xs">{row.original.code}</span>
    ),
  },
  {
    id: "head",
    accessorFn: (d) => (d.head ? `${d.head.firstName} ${d.head.lastName}` : ""),
    header: "Department head",
    cell: ({ row }) =>
      row.original.head ? (
        <Link
          href={`/dashboard/employees/${row.original.head.id}`}
          className="hover:underline"
        >
          {row.original.head.firstName} {row.original.head.lastName}
          <span className="block text-xs text-muted-foreground">
            {row.original.head.designation}
          </span>
        </Link>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: "activeEmployees",
    header: "Employees",
    cell: ({ row }) => (
      <Link
        href={`/dashboard/employees?department=${row.original.id}`}
        className="font-mono tabular-nums hover:underline"
      >
        {row.original.activeEmployees}
      </Link>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => (
      <span className="font-mono text-xs text-muted-foreground">
        {formatDate(row.original.createdAt)}
      </span>
    ),
  },
  {
    id: "actions",
    enableSorting: false,
    size: 48,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row, table }) => {
      const { canWrite, onEdit, onArchive, onRestore } = table.options
        .meta as DepartmentTableMeta
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${row.original.name}`}
            >
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/dashboard/employees?department=${row.original.id}`}>
                <UsersIcon />
                View employees
              </Link>
            </DropdownMenuItem>
            {canWrite ? (
              <>
                <DropdownMenuItem onSelect={() => onEdit(row.original)}>
                  <PencilIcon />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {row.original.archivedAt ? (
                  <DropdownMenuItem onSelect={() => onRestore(row.original)}>
                    <ArchiveRestoreIcon />
                    Restore
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => onArchive(row.original)}
                  >
                    <ArchiveIcon />
                    Archive
                  </DropdownMenuItem>
                )}
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      )
    },
  },
]

export function DepartmentsView({
  departments,
  people,
  canWrite,
  openNew,
}: {
  departments: DepartmentItem[]
  people: PersonOption[]
  canWrite: boolean
  openNew: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [status, setStatus] = useState<StatusFilter>("active")
  const [globalFilter, setGlobalFilter] = useState("")
  const [sorting, setSorting] = useState<SortingState>([
    { id: "name", desc: false },
  ])
  const [editing, setEditing] = useState<DepartmentItem | null>(null)
  const [formOpen, setFormOpen] = useState(openNew && canWrite)
  const [confirm, setConfirm] = useState<DepartmentItem | null>(null)
  const [pending, startTransition] = useTransition()

  const data = useMemo(
    () =>
      departments.filter((d) =>
        status === "all"
          ? true
          : status === "active"
            ? !d.archivedAt
            : Boolean(d.archivedAt)
      ),
    [departments, status]
  )

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table returns non-memoizable functions by design
  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _id, value: string) => {
      const q = value.toLowerCase()
      const d = row.original
      return (
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        (d.description ?? "").toLowerCase().includes(q) ||
        (d.head
          ? `${d.head.firstName} ${d.head.lastName}`.toLowerCase().includes(q)
          : false)
      )
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
    meta: {
      canWrite,
      onEdit: (d) => {
        setEditing(d)
        setFormOpen(true)
      },
      onArchive: (d) => setConfirm(d),
      onRestore: (d) => archive(d, false),
    } satisfies DepartmentTableMeta,
  })

  function archive(dept: DepartmentItem, archived: boolean) {
    startTransition(async () => {
      const result = await setDepartmentArchivedAction(dept.id, archived)
      if (result.ok) {
        toast.success(result.message)
        setConfirm(null)
        router.refresh()
      } else toast.error(result.error)
    })
  }

  function closeForm(open: boolean) {
    setFormOpen(open)
    if (!open) {
      setEditing(null)
      if (openNew) router.replace(pathname)
    }
  }

  const counts = {
    active: departments.filter((d) => !d.archivedAt).length,
    archived: departments.filter((d) => d.archivedAt).length,
    all: departments.length,
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search name, code, head…"
              className="w-full pl-8 sm:w-72"
              aria-label="Search departments"
            />
          </div>
          <Tabs
            value={status}
            onValueChange={(v) => setStatus(v as StatusFilter)}
          >
            <TabsList>
              {(["active", "archived", "all"] as const).map((s) => (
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
        {canWrite ? (
          <Button
            size="sm"
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            <PlusIcon data-icon="inline-start" />
            New department
          </Button>
        ) : null}
      </div>

      <DataTable
        table={table}
        empty={
          <div className="grid justify-items-center gap-2 text-sm text-muted-foreground">
            {departments.length === 0
              ? "No departments yet. Create your first one to start organising people."
              : "No departments match your filters."}
            {canWrite && departments.length === 0 ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setFormOpen(true)}
              >
                <PlusIcon data-icon="inline-start" />
                New department
              </Button>
            ) : null}
          </div>
        }
      />

      {canWrite ? (
        <DepartmentDialog
          key={editing?.id ?? "new"}
          open={formOpen}
          onOpenChange={closeForm}
          department={editing}
          people={people}
          onSaved={() => {
            closeForm(false)
            router.refresh()
          }}
        />
      ) : null}

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {confirm?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              The department is hidden from filters and charts. Its{" "}
              {confirm?.activeEmployees ?? 0} employees keep their assignment
              and QR codes, and you can restore it at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(e) => {
                e.preventDefault()
                if (confirm) archive(confirm, true)
              }}
            >
              {pending ? <Loader2Icon className="animate-spin" /> : null}
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function DepartmentDialog({
  open,
  onOpenChange,
  department,
  people,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  department: DepartmentItem | null
  people: PersonOption[]
  onSaved: () => void
}) {
  const [pending, startTransition] = useTransition()
  const form = useZodForm(departmentSchema, {
    defaultValues: {
      name: department?.name ?? "",
      code: department?.code ?? "",
      description: department?.description ?? "",
      headId: department?.head?.id ?? "",
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await saveDepartmentAction(department?.id ?? null, values)
      if (!result.ok) {
        toast.error(result.error)
        for (const [key, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof DepartmentInput, { message })
        }
        return
      }
      toast.success(result.message)
      onSaved()
    })
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {department ? "Edit department" : "New department"}
          </DialogTitle>
          <DialogDescription>
            Department names appear in vCards as ORG:Company;Department.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={onSubmit} className="grid gap-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Engineering" autoFocus {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Code</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="ENG"
                        className="font-mono uppercase"
                        {...field}
                        onChange={(e) =>
                          field.onChange(e.target.value.toUpperCase())
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="headId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department head</FormLabel>
                  <FormControl>
                    <PersonCombobox
                      people={people}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Choose a department head"
                    />
                  </FormControl>
                  <FormDescription>
                    Only active employees are listed.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder="What this team owns"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2Icon className="animate-spin" /> : null}
                {department ? "Save changes" : "Create department"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

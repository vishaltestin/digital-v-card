"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  KeyRoundIcon,
  Loader2Icon,
  MoreHorizontalIcon,
  PencilIcon,
  PowerIcon,
  PowerOffIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import {
  EmployeeSheet,
  type EditableEmployee,
  type Option,
} from "@/components/employees/employee-sheet"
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
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import {
  deleteEmployeeAction,
  rotateQrAction,
  setEmployeesActiveAction,
} from "../actions"

type Confirm = "rotate" | "delete" | null

export function EmployeeActions({
  employee,
  departments,
  locations,
  canWrite,
}: {
  employee: EditableEmployee
  departments: Option[]
  locations: Option[]
  canWrite: boolean
}) {
  const router = useRouter()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [confirm, setConfirm] = useState<Confirm>(null)
  const [pending, startTransition] = useTransition()

  if (!canWrite) return null

  function toggle() {
    startTransition(async () => {
      const result = await setEmployeesActiveAction(
        [employee.id],
        !employee.isActive
      )
      if (result.ok) {
        toast.success(result.message)
        router.refresh()
      } else toast.error(result.error)
    })
  }

  function runConfirm() {
    startTransition(async () => {
      if (confirm === "rotate") {
        const result = await rotateQrAction(employee.id)
        if (result.ok) {
          toast.success(result.message)
          setConfirm(null)
          router.refresh()
        } else toast.error(result.error)
      } else if (confirm === "delete") {
        const result = await deleteEmployeeAction(employee.id)
        if (result.ok) {
          toast.success(result.message)
          router.push("/dashboard/employees")
        } else toast.error(result.error)
      }
    })
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={toggle} disabled={pending}>
        {employee.isActive ? (
          <PowerOffIcon data-icon="inline-start" />
        ) : (
          <PowerIcon data-icon="inline-start" />
        )}
        {employee.isActive ? "Deactivate" : "Activate"}
      </Button>
      <Button size="sm" onClick={() => setSheetOpen(true)}>
        <PencilIcon data-icon="inline-start" />
        Edit
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon-sm" aria-label="More actions">
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setConfirm("rotate")}>
            <KeyRoundIcon />
            Rotate QR token
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setConfirm("delete")}
          >
            <Trash2Icon />
            Delete employee
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EmployeeSheet
        key={sheetOpen ? "open" : "closed"}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        employee={employee}
        departments={departments}
        locations={locations}
        onSaved={() => router.refresh()}
      />

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "rotate"
                ? "Issue a new QR token?"
                : "Delete this employee?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "rotate"
                ? "Printed Dynamic Card QR codes and shared card links stop working straight away. Instant vCard codes are not affected. Reprint this employee's badge afterwards."
                : "This permanently removes the profile, scan history and public card. Deactivate instead if you want to keep history."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={confirm === "delete" ? "destructive" : "default"}
              disabled={pending}
              onClick={(e) => {
                e.preventDefault()
                runConfirm()
              }}
            >
              {pending ? <Loader2Icon className="animate-spin" /> : null}
              {confirm === "rotate" ? "Rotate token" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  Loader2Icon,
  MapPinIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { useZodForm } from "@/hooks/use-zod-form"
import { locationSchema } from "@/lib/validation/company"
import type { z } from "zod"

import {
  deleteLocationAction,
  saveLocationAction,
  setPrimaryLocationAction,
} from "./actions"

export type LocationItem = {
  id: string
  name: string
  line1: string
  line2: string
  city: string
  region: string
  postalCode: string
  country: string
  isPrimary: boolean
  employees: number
}

type LocationInput = z.input<typeof locationSchema>

export function LocationsPanel({
  locations,
  canEdit,
}: {
  locations: LocationItem[]
  canEdit: boolean
}) {
  const router = useRouter()
  const [editing, setEditing] = useState<LocationItem | null>(null)
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState<LocationItem | null>(null)
  const [pending, startTransition] = useTransition()

  function run(
    fn: () => Promise<{ ok: boolean; error?: string; message?: string }>,
    after?: () => void
  ) {
    startTransition(async () => {
      const result = await fn()
      if (result.ok) {
        toast.success(result.message)
        after?.()
        router.refresh()
      } else toast.error(result.error)
    })
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          An employee&apos;s office is used as the vCard work address
          (ADR;TYPE=WORK).
        </p>
        {canEdit ? (
          <Button
            size="sm"
            onClick={() => {
              setEditing(null)
              setOpen(true)
            }}
          >
            <PlusIcon data-icon="inline-start" />
            Add office
          </Button>
        ) : null}
      </div>
      <ul className="divide-y rounded-lg border">
        {locations.map((l) => (
          <li key={l.id} className="flex items-start gap-4 px-4 py-3">
            <MapPinIcon className="mt-0.5 size-4 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{l.name}</span>
                {l.isPrimary ? <Badge variant="brand">Primary</Badge> : null}
              </div>
              <p className="text-sm text-muted-foreground">
                {[l.line1, l.line2, l.city, l.region, l.postalCode, l.country]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {l.employees} {l.employees === 1 ? "person" : "people"}
            </span>
            {canEdit ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Actions for ${l.name}`}
                  >
                    <MoreHorizontalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() => {
                      setEditing(l)
                      setOpen(true)
                    }}
                  >
                    <PencilIcon />
                    Edit
                  </DropdownMenuItem>
                  {!l.isPrimary ? (
                    <DropdownMenuItem
                      onSelect={() => run(() => setPrimaryLocationAction(l.id))}
                    >
                      <StarIcon />
                      Make primary
                    </DropdownMenuItem>
                  ) : null}
                  {!l.isPrimary ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => setDeleting(l)}
                      >
                        <Trash2Icon />
                        Delete
                      </DropdownMenuItem>
                    </>
                  ) : null}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </li>
        ))}
        {locations.length === 0 ? (
          <li className="px-4 py-10 text-center text-sm text-muted-foreground">
            No offices yet.
          </li>
        ) : null}
      </ul>

      {canEdit ? (
        <LocationDialog
          key={`${editing?.id ?? "new"}-${open}`}
          open={open}
          onOpenChange={setOpen}
          location={editing}
          onSaved={() => {
            setOpen(false)
            router.refresh()
          }}
        />
      ) : null}

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.employees
                ? `${deleting.employees} employees are assigned here. They will have no office, and their vCards will no longer include a work address.`
                : "No employees are assigned to this office."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(e) => {
                e.preventDefault()
                if (deleting)
                  run(
                    () => deleteLocationAction(deleting.id),
                    () => setDeleting(null)
                  )
              }}
            >
              {pending ? <Loader2Icon className="animate-spin" /> : null}
              Delete office
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function LocationDialog({
  open,
  onOpenChange,
  location,
  onSaved,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  location: LocationItem | null
  onSaved: () => void
}) {
  const [pending, startTransition] = useTransition()
  const form = useZodForm(locationSchema, {
    defaultValues: {
      name: location?.name ?? "",
      line1: location?.line1 ?? "",
      line2: location?.line2 ?? "",
      city: location?.city ?? "",
      region: location?.region ?? "",
      postalCode: location?.postalCode ?? "",
      country: location?.country ?? "",
    },
  })

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await saveLocationAction(location?.id ?? null, values)
      if (!result.ok) {
        toast.error(result.error)
        for (const [key, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof LocationInput, { message })
        }
        return
      }
      toast.success(result.message)
      onSaved()
    })
  })

  const text = (
    name: keyof LocationInput,
    label: string,
    extra?: { className?: string; autoComplete?: string }
  ) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={extra?.className}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input autoComplete={extra?.autoComplete} {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{location ? "Edit office" : "Add office"}</DialogTitle>
          <DialogDescription>
            Changing an address updates the QR code of everyone assigned to this
            office.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={onSubmit} className="grid gap-4" noValidate>
            {text("name", "Office name")}
            {text("line1", "Street address", { autoComplete: "address-line1" })}
            {text("line2", "Suite / floor", { autoComplete: "address-line2" })}
            <div className="grid gap-4 sm:grid-cols-2">
              {text("city", "City", { autoComplete: "address-level2" })}
              {text("region", "State / region", {
                autoComplete: "address-level1",
              })}
              {text("postalCode", "Postal code", {
                autoComplete: "postal-code",
              })}
              {text("country", "Country", { autoComplete: "country-name" })}
            </div>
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
                {location ? "Save office" : "Add office"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

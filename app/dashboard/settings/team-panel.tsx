"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  CopyIcon,
  Loader2Icon,
  MailIcon,
  Trash2Icon,
  UserPlusIcon,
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
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useZodForm } from "@/hooks/use-zod-form"
import { formatDate } from "@/lib/format"
import { ROLE_LABELS, ROLES, type Role } from "@/lib/rbac"
import { inviteSchema } from "@/lib/validation/auth"

import {
  inviteMemberAction,
  removeMemberAction,
  revokeInvitationAction,
  updateMemberRoleAction,
} from "./actions"

export type MemberItem = {
  id: string
  userId: string
  name: string
  email: string
  role: Role
  createdAt: string
}
export type InvitationItem = {
  id: string
  email: string
  role: Role
  token: string
  expiresAt: string
}

const ROLE_HINTS: Record<Role, string> = {
  ADMIN: "Everything, including branding, team and audit log",
  HR_MANAGER: "Manage departments, employees, imports and QR codes",
  VIEWER: "Read-only. Can download QR assets",
}

export function TeamPanel({
  members,
  invitations,
  canManage,
  currentUserId,
  baseUrl,
}: {
  members: MemberItem[]
  invitations: InvitationItem[]
  canManage: boolean
  currentUserId: string
  baseUrl: string
}) {
  const router = useRouter()
  const [inviteOpen, setInviteOpen] = useState(false)
  const [removing, setRemoving] = useState<MemberItem | null>(null)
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

  async function copy(link: string) {
    try {
      await navigator.clipboard.writeText(link)
      toast.success("Invitation link copied")
    } catch {
      toast.error("Could not copy. Select the link and copy it manually.")
    }
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-3">
        {ROLES.map((r) => (
          <div key={r} className="bg-background px-4 py-3">
            <p className="text-sm font-medium">{ROLE_LABELS[r]}</p>
            <p className="text-xs text-muted-foreground">{ROLE_HINTS[r]}</p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-lg border">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-sm font-medium">Members</h3>
          {canManage ? (
            <Button size="sm" onClick={() => setInviteOpen(true)}>
              <UserPlusIcon data-icon="inline-start" />
              Invite
            </Button>
          ) : null}
        </div>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-xs">Name</TableHead>
              <TableHead className="text-xs">Role</TableHead>
              <TableHead className="text-xs">Joined</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  <p className="font-medium">
                    {m.name}{" "}
                    {m.userId === currentUserId ? (
                      <span className="text-xs text-muted-foreground">
                        (you)
                      </span>
                    ) : null}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {m.email}
                  </p>
                </TableCell>
                <TableCell>
                  {canManage ? (
                    <Select
                      value={m.role}
                      onValueChange={(v) =>
                        run(() => updateMemberRoleAction(m.id, v))
                      }
                      disabled={pending}
                    >
                      <SelectTrigger
                        size="sm"
                        className="w-40"
                        aria-label={`Role for ${m.name}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge variant={m.role === "ADMIN" ? "brand" : "neutral"}>
                      {ROLE_LABELS[m.role]}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {formatDate(m.createdAt)}
                </TableCell>
                <TableCell>
                  {canManage ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove ${m.name}`}
                          onClick={() => setRemoving(m)}
                        >
                          <Trash2Icon />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Remove from workspace</TooltipContent>
                    </Tooltip>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {invitations.length ? (
        <section className="overflow-hidden rounded-lg border">
          <div className="border-b px-4 py-3">
            <h3 className="text-sm font-medium">Pending invitations</h3>
          </div>
          <ul className="divide-y">
            {invitations.map((i) => {
              const link = `${baseUrl}/invite/${i.token}`
              return (
                <li
                  key={i.id}
                  className="flex flex-wrap items-center gap-3 px-4 py-2.5"
                >
                  <MailIcon className="size-4 text-muted-foreground" />
                  <span className="font-mono text-sm">{i.email}</span>
                  <Badge variant="neutral">{ROLE_LABELS[i.role]}</Badge>
                  <span className="text-xs text-muted-foreground">
                    expires {formatDate(i.expiresAt)}
                  </span>
                  {canManage ? (
                    <div className="ml-auto flex gap-1">
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => copy(link)}
                      >
                        <CopyIcon data-icon="inline-start" />
                        Copy link
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        disabled={pending}
                        onClick={() => run(() => revokeInvitationAction(i.id))}
                      >
                        Revoke
                      </Button>
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {canManage ? (
        <InviteDialog
          key={String(inviteOpen)}
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          onInvited={async (link) => {
            setInviteOpen(false)
            router.refresh()
            await copy(link)
          }}
        />
      ) : null}

      <AlertDialog
        open={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They lose access to this workspace immediately. Their user account
              and other workspaces are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={(e) => {
                e.preventDefault()
                if (removing)
                  run(
                    () => removeMemberAction(removing.id),
                    () => setRemoving(null)
                  )
              }}
            >
              {pending ? <Loader2Icon className="animate-spin" /> : null}
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function InviteDialog({
  open,
  onOpenChange,
  onInvited,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  onInvited: (link: string) => void
}) {
  const [pending, startTransition] = useTransition()
  const form = useZodForm(inviteSchema, {
    defaultValues: { email: "", role: "HR_MANAGER" },
  })

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await inviteMemberAction(values)
      if (!result.ok) {
        toast.error(result.error)
        if (result.fieldErrors?.email)
          form.setError("email", { message: result.fieldErrors.email })
        return
      }
      toast.success(result.message)
      onInvited(result.data.link)
    })
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a teammate</DialogTitle>
          <DialogDescription>
            We&apos;ll email a link that expires in 7 days. It&apos;s also
            copied to your clipboard.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={onSubmit} className="grid gap-4" noValidate>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="teammate@company.com"
                      autoFocus
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {ROLE_HINTS[field.value as Role]}
                  </FormDescription>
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
                Send invitation
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

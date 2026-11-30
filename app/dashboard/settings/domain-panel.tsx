"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  CheckCircle2Icon,
  CheckIcon,
  CopyIcon,
  GlobeIcon,
  Loader2Icon,
  RefreshCwIcon,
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { useZodForm } from "@/hooks/use-zod-form"
import {
  customDomainSchema,
  domainVerificationRecord,
  type CustomDomainInput,
} from "@/lib/validation/company"

import {
  removeCustomDomainAction,
  setCustomDomainAction,
  verifyCustomDomainAction,
} from "./actions"

export type DomainState = {
  domain: string | null
  token: string | null
  verifiedAt: string | null
}

function CopyCell({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <span className="flex min-w-0 items-center gap-1">
      <code className="min-w-0 truncate font-mono text-xs">{value}</code>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={`Copy ${value}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1200)
          } catch {
            toast.error("Clipboard is blocked in this browser")
          }
        }}
      >
        {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
      </Button>
    </span>
  )
}

export function DomainPanel({
  state,
  appHost,
  sampleSlug,
  canEdit,
}: {
  state: DomainState
  appHost: string
  sampleSlug: string | null
  canEdit: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const form = useZodForm(customDomainSchema, {
    defaultValues: { domain: state.domain ?? "" },
    disabled: !canEdit,
  })

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await setCustomDomainAction(values)
      if (!result.ok) {
        toast.error(result.error)
        for (const [key, message] of Object.entries(result.fieldErrors ?? {}))
          form.setError(key as keyof CustomDomainInput, { message })
        return
      }
      toast.success(result.message)
      router.refresh()
    })
  })

  function verify() {
    startTransition(async () => {
      const result = await verifyCustomDomainAction()
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(result.message)
      router.refresh()
    })
  }

  function remove() {
    startTransition(async () => {
      const result = await removeCustomDomainAction()
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(result.message)
      form.reset({ domain: "" })
      router.refresh()
    })
  }

  const txt =
    state.domain && state.token
      ? domainVerificationRecord(state.domain, state.token)
      : null
  const target = appHost.split(":")[0]

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="grid content-start gap-6">
        <section className="rounded-lg border bg-card">
          <div className="border-b px-4 py-3">
            <h2 className="text-sm font-semibold">Custom domain</h2>
            <p className="text-xs text-muted-foreground">
              Serve employee cards from your own domain, for example
              cards.yourcompany.com.
            </p>
          </div>
          <Form {...form}>
            <form
              onSubmit={onSubmit}
              noValidate
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start"
            >
              <FormField
                control={form.control}
                name="domain"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel className="sr-only">Domain</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="cards.yourcompany.com"
                        className="font-mono"
                        autoComplete="off"
                        spellCheck={false}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Use a subdomain. Changing it requires verifying again.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={pending || !canEdit}>
                {pending ? (
                  <Loader2Icon
                    data-icon="inline-start"
                    className="animate-spin"
                  />
                ) : (
                  <GlobeIcon data-icon="inline-start" />
                )}
                {state.domain ? "Update domain" : "Add domain"}
              </Button>
            </form>
          </Form>
        </section>

        {state.domain && txt ? (
          <section className="rounded-lg border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
              <div className="flex items-center gap-2">
                <h2 className="font-mono text-sm font-semibold">
                  {state.domain}
                </h2>
                {state.verifiedAt ? (
                  <Badge variant="success" className="gap-1">
                    <CheckCircle2Icon />
                    Verified
                  </Badge>
                ) : (
                  <Badge variant="warning">Pending DNS</Badge>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={state.verifiedAt ? "outline" : "default"}
                  onClick={verify}
                  disabled={pending || !canEdit}
                >
                  <RefreshCwIcon data-icon="inline-start" />
                  {state.verifiedAt ? "Re-check" : "Verify DNS"}
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={pending || !canEdit}
                    >
                      Remove
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Remove {state.domain}?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        New links and QR codes go back to the default address.
                        Dynamic QR codes already printed with this domain stop
                        resolving once its DNS is removed.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={remove}>
                        Remove domain
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-[13px]">
                <thead className="bg-subtle text-2xs tracking-[0.06em] text-muted-foreground uppercase">
                  <tr className="border-b">
                    <th className="px-4 py-2 font-medium">Type</th>
                    <th className="px-4 py-2 font-medium">Host</th>
                    <th className="px-4 py-2 font-medium">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  <tr>
                    <td className="px-4 py-2.5 font-mono text-xs">CNAME</td>
                    <td className="max-w-[14rem] px-4 py-2.5">
                      <CopyCell value={state.domain} />
                    </td>
                    <td className="max-w-[14rem] px-4 py-2.5">
                      <CopyCell value={target} />
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-mono text-xs">TXT</td>
                    <td className="max-w-[14rem] px-4 py-2.5">
                      <CopyCell value={txt.host} />
                    </td>
                    <td className="max-w-[14rem] px-4 py-2.5">
                      <CopyCell value={txt.value} />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="border-t px-4 py-3 text-xs text-muted-foreground">
              {state.verifiedAt
                ? "Verified. Dynamic QR codes, NFC URLs and share links now use this domain. Download fresh Dynamic QR codes if you printed any before."
                : "Add both records at your DNS provider, wait a few minutes, then press Verify DNS. HTTPS certificates are issued by your hosting platform once the CNAME resolves."}
            </p>
          </section>
        ) : null}
      </div>

      <aside className="grid content-start gap-3 rounded-lg border bg-subtle p-4 text-[13px]">
        <p className="text-2xs font-medium tracking-[0.06em] text-muted-foreground uppercase">
          How links change
        </p>
        <dl className="grid gap-3">
          <div>
            <dt className="text-xs text-muted-foreground">Default</dt>
            <dd className="font-mono text-xs break-all">
              {appHost}/c/{sampleSlug ?? "jane-doe-k3m9x2qa7b"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">With your domain</dt>
            <dd className="font-mono text-xs break-all">
              {state.domain ?? "cards.yourcompany.com"}/
              {sampleSlug ?? "jane-doe-k3m9x2qa7b"}
            </dd>
          </div>
        </dl>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Cards from other workspaces are never served on your domain.
        </p>
      </aside>
    </div>
  )
}

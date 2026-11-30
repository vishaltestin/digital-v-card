"use client"

import { useMemo, useTransition } from "react"
import { useRouter } from "next/navigation"
import { useWatch } from "react-hook-form"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import { ColorInput } from "@/components/forms/color-input"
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
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useZodForm } from "@/hooks/use-zod-form"
import { qrPayload } from "@/lib/cards"
import { analyzeScannability, renderQrSvg } from "@/lib/qr/render"
import {
  CARD_FIELD_LABELS,
  cardTemplateSchema,
  type CardFields,
  type CardTemplateInput,
} from "@/lib/validation/company"

import { updateCardTemplateAction } from "./actions"

const SAMPLE = {
  firstName: "Alex",
  lastName: "Morgan",
  designation: "Head of Operations",
  workEmail: "alex.morgan@example.com",
  personalEmail: "alex@gmail.com",
  mobileCountryCode: "+91",
  mobileNumber: "98100 12345",
  workCountryCode: "+91",
  workNumber: "11 4050 6000",
  website: null,
  linkedinUrl: "https://www.linkedin.com/in/alexmorgan",
  xUrl: "https://x.com/alexmorgan",
  instagramUrl: null,
  facebookUrl: null,
  youtubeUrl: null,
  bio: "Runs facilities and vendor operations.",
  avatarData: null,
  cardSlug: "alex-morgan-sample00",
  department: { name: "Operations" },
  officeLocation: {
    line1: "14 Barakhamba Road",
    line2: null,
    city: "New Delhi",
    region: "Delhi",
    postalCode: "110001",
    country: "India",
  },
}

export function TemplateForm({
  defaults,
  canEdit,
  logoData,
  companyName,
  website,
  baseUrl,
}: {
  defaults: CardTemplateInput
  canEdit: boolean
  logoData: string | null
  companyName: string
  website: string
  baseUrl: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const form = useZodForm(cardTemplateSchema, {
    defaultValues: defaults,
    disabled: !canEdit,
  })
  const values = useWatch({ control: form.control })

  const preview = useMemo(() => {
    const parsed = cardTemplateSchema.safeParse(values)
    const tpl = parsed.success ? parsed.data : defaults
    const payload = qrPayload(
      SAMPLE,
      {
        name: companyName,
        website: website || null,
        cardFields: tpl.cardFields,
      },
      tpl.qrDefaults.mode,
      baseUrl
    )
    const opts = {
      fgColor: tpl.qrDefaults.fgColor,
      bgColor: tpl.qrDefaults.bgColor,
      logoDataUrl: tpl.qrDefaults.showLogo ? logoData : null,
      size: 400,
    }
    return {
      svg: renderQrSvg(payload, opts),
      report: analyzeScannability(payload, opts),
      bg: opts.bgColor,
    }
  }, [values, defaults, companyName, website, baseUrl, logoData])

  const onSubmit = form.handleSubmit((data) => {
    startTransition(async () => {
      const result = await updateCardTemplateAction(data)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(result.message)
      form.reset(data)
      router.refresh()
    })
  })

  return (
    <Form {...form}>
      <form
        onSubmit={onSubmit}
        noValidate
        className="grid gap-6 lg:grid-cols-[1fr_280px]"
      >
        <div className="grid content-start gap-6">
          <section className="rounded-lg border">
            <div className="border-b px-4 py-3">
              <h3 className="text-sm font-medium">Default QR template</h3>
              <p className="text-xs text-muted-foreground">
                Applies to new downloads, bulk exports and printed badges.
              </p>
            </div>
            <div className="grid gap-5 p-4">
              <FormField
                control={form.control}
                name="qrDefaults.mode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Default mode</FormLabel>
                    <FormControl>
                      <ToggleGroup
                        type="single"
                        variant="outline"
                        value={field.value}
                        onValueChange={(v) => v && field.onChange(v)}
                        disabled={!canEdit}
                        className="max-w-md"
                      >
                        <ToggleGroupItem value="VCARD" className="flex-1">
                          Instant vCard (offline)
                        </ToggleGroupItem>
                        <ToggleGroupItem value="DYNAMIC" className="flex-1">
                          Dynamic Card (tracked)
                        </ToggleGroupItem>
                      </ToggleGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid max-w-md gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="qrDefaults.fgColor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Foreground</FormLabel>
                      <FormControl>
                        <ColorInput
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          disabled={!canEdit}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="qrDefaults.bgColor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Background</FormLabel>
                      <FormControl>
                        <ColorInput
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          disabled={!canEdit}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="qrDefaults.showLogo"
                render={({ field }) => (
                  <FormItem className="flex max-w-md flex-row items-center justify-between gap-4 rounded-lg border px-3 py-2.5">
                    <div className="grid gap-1">
                      <FormLabel>Logo badge in QR centre</FormLabel>
                      <FormDescription>
                        {logoData
                          ? "Uses error correction level H."
                          : "Upload a logo under General first."}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        disabled={!canEdit || !logoData}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </section>

          <section className="rounded-lg border">
            <div className="border-b px-4 py-3">
              <h3 className="text-sm font-medium">Card fields</h3>
              <p className="text-xs text-muted-foreground">
                Name, title, company, department, mobile and work email are
                always included.
              </p>
            </div>
            <ul className="divide-y">
              {(Object.keys(CARD_FIELD_LABELS) as Array<keyof CardFields>).map(
                (key) => (
                  <FormField
                    key={key}
                    control={form.control}
                    name={`cardFields.${key}`}
                    render={({ field }) => (
                      <li className="flex items-center justify-between gap-4 px-4 py-2.5">
                        <FormItem className="flex w-full flex-row items-center justify-between gap-4">
                          <div className="grid gap-0.5">
                            <FormLabel className="font-normal">
                              {CARD_FIELD_LABELS[key].label}
                            </FormLabel>
                            <FormDescription className="font-mono text-[11px]">
                              {CARD_FIELD_LABELS[key].hint}
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              disabled={!canEdit}
                            />
                          </FormControl>
                        </FormItem>
                      </li>
                    )}
                  />
                )
              )}
            </ul>
          </section>

          {canEdit ? (
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                disabled={pending || !form.formState.isDirty}
                onClick={() => form.reset(defaults)}
              >
                Discard
              </Button>
              <Button
                type="submit"
                disabled={pending || !form.formState.isDirty}
              >
                {pending ? <Loader2Icon className="animate-spin" /> : null}
                Save template
              </Button>
            </div>
          ) : null}
        </div>

        <aside className="grid content-start gap-3">
          <p className="text-xs font-medium text-muted-foreground">
            Sample preview
          </p>
          <div
            className="aspect-square overflow-hidden rounded-lg border [&_svg]:h-full [&_svg]:w-full"
            style={{ backgroundColor: preview.bg }}
            dangerouslySetInnerHTML={{ __html: preview.svg }}
          />
          <div className="flex justify-between font-mono text-xs text-muted-foreground tabular-nums">
            <span>
              v{preview.report.version} · {preview.report.payloadBytes} B
            </span>
            <span>{preview.report.score}/100</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Uses a sample employee so you can check density before saving.
          </p>
        </aside>
      </form>
    </Form>
  )
}

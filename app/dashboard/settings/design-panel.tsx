"use client"

import { useMemo, useTransition } from "react"
import { useRouter } from "next/navigation"
import { useWatch } from "react-hook-form"
import { CheckIcon, ExternalLinkIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import { CardView } from "@/components/card/card-view"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { useZodForm } from "@/hooks/use-zod-form"
import {
  CARD_TEMPLATE_IDS,
  CARD_TEMPLATES,
  type CardTemplateId,
} from "@/lib/card-templates"
import { buildCardView, SAMPLE_CARD } from "@/lib/card-view"
import { cn } from "@/lib/utils"
import { cardDesignSchema, type CardFields } from "@/lib/validation/company"

import { updateCardDesignAction } from "./actions"

const THUMB_SCALE = 0.5
const CARD_WIDTH = 360

export function DesignPanel({
  current,
  overrides,
  canEdit,
  company,
  cardFields,
  baseUrl,
  sampleSlug,
}: {
  current: CardTemplateId
  /** Employees with their own design override. */
  overrides: number
  canEdit: boolean
  company: {
    name: string
    logoData: string | null
    accentColor: string
    website: string
  }
  cardFields: CardFields
  baseUrl: string
  sampleSlug: string | null
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const form = useZodForm(cardDesignSchema, {
    defaultValues: { template: current, applyToAll: false },
    disabled: !canEdit,
  })
  const selected = useWatch({ control: form.control, name: "template" })
  const applyToAll = useWatch({ control: form.control, name: "applyToAll" })

  // Sample person with this workspace's name, logo, colour and field toggles.
  const views = useMemo(() => {
    const source = {
      ...SAMPLE_CARD,
      company: {
        ...SAMPLE_CARD.company,
        name: company.name,
        logoData: company.logoData,
        accentColor: company.accentColor,
        website: company.website || SAMPLE_CARD.company.website,
      },
    }
    return Object.fromEntries(
      CARD_TEMPLATE_IDS.map((id) => [
        id,
        buildCardView(source, cardFields, {
          shareUrl: `${baseUrl}/c/${SAMPLE_CARD.cardSlug}`,
          template: id,
        }),
      ])
    ) as Record<CardTemplateId, ReturnType<typeof buildCardView>>
  }, [company, cardFields, baseUrl])

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await updateCardDesignAction(values)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      const cleared = result.data.overridesCleared
      toast.success(result.message, {
        description:
          cleared > 0
            ? `${cleared} personal override${cleared === 1 ? "" : "s"} cleared.`
            : undefined,
      })
      form.reset({ template: values.template, applyToAll: false })
      router.refresh()
    })
  })

  const dirty = selected !== current
  const meta = CARD_TEMPLATES[selected]

  return (
    <Form {...form}>
      <form
        onSubmit={onSubmit}
        className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_400px]"
      >
        <div className="grid content-start gap-6">
          <div>
            <h3 className="text-sm font-medium">Card design</h3>
            <p className="mt-1 max-w-xl text-xs text-muted-foreground">
              Pick how every digital card looks when someone scans a QR code,
              taps an NFC tag or opens a card link. Colours come from your brand
              accent in General; the fields shown follow the QR template tab.
            </p>
          </div>

          <FormField
            control={form.control}
            name="template"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="sr-only">Design</FormLabel>
                <div
                  role="radiogroup"
                  aria-label="Card design"
                  className="grid grid-cols-[repeat(auto-fill,minmax(188px,1fr))] gap-4"
                >
                  {CARD_TEMPLATE_IDS.map((id) => {
                    const active = field.value === id
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={!canEdit}
                        data-design={id}
                        onClick={() => field.onChange(id)}
                        className={cn(
                          "group grid gap-2.5 rounded-lg border p-2.5 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed",
                          active
                            ? "border-primary ring-1 ring-primary"
                            : "hover:border-foreground/25"
                        )}
                      >
                        <div
                          className="relative mx-auto overflow-hidden rounded-md border bg-muted"
                          style={{
                            width: CARD_WIDTH * THUMB_SCALE,
                            height: 300,
                          }}
                        >
                          <div
                            style={{
                              width: CARD_WIDTH,
                              transform: `scale(${THUMB_SCALE})`,
                              transformOrigin: "top left",
                            }}
                          >
                            <CardView view={views[id]} preview />
                          </div>
                          {active ? (
                            <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                              <CheckIcon className="size-3" />
                            </span>
                          ) : null}
                        </div>
                        <div className="px-0.5">
                          <p className="flex items-center gap-2 text-sm font-medium">
                            {CARD_TEMPLATES[id].name}
                            {id === current ? (
                              <span className="rounded border px-1.5 py-px text-[10px] font-normal text-muted-foreground">
                                Current
                              </span>
                            ) : null}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                            {CARD_TEMPLATES[id].description}
                          </p>
                        </div>
                      </button>
                    )
                  })}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {overrides > 0 ? (
            <FormField
              control={form.control}
              name="applyToAll"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start gap-3 rounded-lg border px-3 py-3">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(v === true)}
                    />
                  </FormControl>
                  <div className="grid gap-1">
                    <FormLabel>Apply to everyone</FormLabel>
                    <FormDescription>
                      <span className="font-mono tabular-nums">
                        {overrides}
                      </span>{" "}
                      {overrides === 1 ? "employee has" : "employees have"} a
                      personal design. Tick to reset them to this one.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
          ) : null}

          {canEdit ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                disabled={pending || (!dirty && !applyToAll)}
              >
                {pending ? <Loader2Icon className="animate-spin" /> : null}
                Save design
              </Button>
              {dirty ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    form.reset({ template: current, applyToAll: false })
                  }
                >
                  Reset
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        <aside className="grid content-start gap-3 xl:sticky xl:top-20">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">{meta.name} preview</p>
              <p className="text-xs text-muted-foreground">
                Sample person, your branding.
              </p>
            </div>
            {sampleSlug ? (
              <Button asChild variant="outline" size="sm">
                <a
                  href={`/c/${sampleSlug}?design=${selected}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLinkIcon />
                  Open a real card
                </a>
              </Button>
            ) : null}
          </div>
          <div
            className="overflow-hidden rounded-lg border p-5"
            style={{ background: meta.palette.page }}
          >
            <div className="mx-auto max-h-[720px] max-w-[360px] overflow-y-auto rounded-md border border-black/5">
              <CardView view={views[selected]} preview />
            </div>
          </div>
        </aside>
      </form>
    </Form>
  )
}

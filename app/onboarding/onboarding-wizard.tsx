"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { useWatch } from "react-hook-form"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  Loader2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { ColorInput } from "@/components/forms/color-input"
import { ImageUpload } from "@/components/forms/image-upload"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useZodForm } from "@/hooks/use-zod-form"
import { readableText } from "@/lib/color"
import { slugify } from "@/lib/slug"
import { cn } from "@/lib/utils"
import {
  INDUSTRIES,
  ONBOARDING_STEPS,
  onboardingSchema,
  type OnboardingInput,
} from "@/lib/validation/company"

import { checkSlugAction, completeOnboardingAction } from "./actions"

const ACCENTS = [
  "#2563EB",
  "#0F766E",
  "#B45309",
  "#BE123C",
  "#111111",
  "#4D7C0F",
]

export function OnboardingWizard({ userName }: { userName: string }) {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [slugTouched, setSlugTouched] = useState(false)
  const [pending, startTransition] = useTransition()

  const form = useZodForm(onboardingSchema, {
    defaultValues: {
      name: "",
      slug: "",
      industry: undefined as unknown as OnboardingInput["industry"],
      logoData: "",
      website: "",
      accentColor: "#2563EB",
      supportEmail: "",
      supportPhone: "",
      location: {
        name: "Headquarters",
        line1: "",
        line2: "",
        city: "",
        region: "",
        postalCode: "",
        country: "India",
      },
    },
  })
  const values = useWatch({ control: form.control })

  async function next() {
    const fields = ONBOARDING_STEPS[step].fields as unknown as Array<
      keyof OnboardingInput
    >
    const valid = await form.trigger(fields, { shouldFocus: true })
    if (!valid) return
    if (step === 0) {
      const available = await checkSlugAction(form.getValues("slug"))
      if (!available) {
        form.setError(
          "slug",
          { message: "That workspace URL is already taken" },
          { shouldFocus: true }
        )
        return
      }
    }
    setStep((s) => Math.min(s + 1, ONBOARDING_STEPS.length - 1))
  }

  const onSubmit = form.handleSubmit(
    (data) => {
      startTransition(async () => {
        const result = await completeOnboardingAction(data)
        if (!result.ok) {
          form.setError("root", { message: result.error })
          for (const [key, message] of Object.entries(
            result.fieldErrors ?? {}
          )) {
            form.setError(key as keyof OnboardingInput, { message })
          }
          if (result.fieldErrors?.slug || result.fieldErrors?.name) setStep(0)
          return
        }
        toast.success("Workspace created", {
          description: "Next, add your departments and people.",
        })
        router.push("/dashboard")
        router.refresh()
      })
    },
    (errors) => {
      const firstStep = ONBOARDING_STEPS.findIndex((s) =>
        (s.fields as readonly string[]).some((f) => f in errors)
      )
      if (firstStep >= 0) setStep(firstStep)
    }
  )

  const isLast = step === ONBOARDING_STEPS.length - 1
  const accent = /^#[0-9a-fA-F]{6}$/.test(values.accentColor ?? "")
    ? values.accentColor!
    : "#2563EB"

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
      <div>
        <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
          Step {step + 1} of {ONBOARDING_STEPS.length}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          {step === 0
            ? `Welcome, ${userName.split(" ")[0]}. Tell us about your company.`
            : null}
          {step === 1 ? "Make the cards look like yours" : null}
          {step === 2 ? "Where is your main office?" : null}
        </h1>

        <ol
          className="mt-6 grid grid-cols-3 gap-2"
          aria-label="Onboarding progress"
        >
          {ONBOARDING_STEPS.map((s, i) => (
            <li key={s.id} className="grid gap-2">
              <Progress
                value={i < step ? 100 : i === step ? 50 : 0}
                className="h-1"
              />
              <span
                className={cn(
                  "flex items-center gap-1.5 text-xs",
                  i <= step ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {i < step ? (
                  <CheckIcon className="size-3" />
                ) : (
                  <span className="font-mono tabular-nums">0{i + 1}</span>
                )}
                {s.title}
              </span>
            </li>
          ))}
        </ol>

        <Form {...form}>
          <form onSubmit={onSubmit} className="mt-8 grid gap-6" noValidate>
            {form.formState.errors.root?.message ? (
              <Alert variant="destructive">
                <AlertDescription>
                  {form.formState.errors.root.message}
                </AlertDescription>
              </Alert>
            ) : null}

            {step === 0 ? (
              <>
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Northwind Labs"
                          autoFocus
                          {...field}
                          onChange={(e) => {
                            field.onChange(e)
                            if (!slugTouched)
                              form.setValue("slug", slugify(e.target.value))
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Workspace URL</FormLabel>
                      <div className="flex items-center rounded-lg border focus-within:ring-3 focus-within:ring-ring/50">
                        <span className="border-r px-3 font-mono text-xs text-muted-foreground">
                          digitalfueled/
                        </span>
                        <FormControl>
                          <Input
                            className="border-0 font-mono shadow-none focus-visible:ring-0"
                            {...field}
                            onChange={(e) => {
                              setSlugTouched(true)
                              field.onChange(
                                slugify(e.target.value.replace(/\s/g, "-")) ||
                                  e.target.value.toLowerCase()
                              )
                            }}
                          />
                        </FormControl>
                      </div>
                      <FormDescription>
                        Lowercase letters, numbers and dashes.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="industry"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Industry</FormLabel>
                      <Select
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select an industry" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {INDUSTRIES.map((i) => (
                            <SelectItem key={i} value={i}>
                              {i}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            ) : null}

            {step === 1 ? (
              <>
                <FormField
                  control={form.control}
                  name="logoData"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Logo</FormLabel>
                      <FormControl>
                        <ImageUpload
                          value={field.value}
                          onChange={field.onChange}
                          maxSize={256}
                          label="Upload logo"
                        />
                      </FormControl>
                      <FormDescription>
                        Shown on cards and badges, and optionally in the centre
                        of QR codes.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Website</FormLabel>
                      <FormControl>
                        <Input
                          type="url"
                          placeholder="https://northwind.dev"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="accentColor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Brand accent</FormLabel>
                      <FormControl>
                        <ColorInput
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          className="max-w-56"
                        />
                      </FormControl>
                      <div className="flex gap-1.5">
                        {ACCENTS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`Use ${c}`}
                            onClick={() =>
                              form.setValue("accentColor", c, {
                                shouldValidate: true,
                              })
                            }
                            className={cn(
                              "size-6 rounded-md border",
                              field.value.toUpperCase() === c &&
                                "ring-2 ring-ring ring-offset-2 ring-offset-background"
                            )}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            ) : null}

            {step === 2 ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="location.name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Office name</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="location.country"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Country</FormLabel>
                        <FormControl>
                          <Input autoComplete="country-name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="location.line1"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Street address</FormLabel>
                      <FormControl>
                        <Input
                          autoComplete="address-line1"
                          placeholder="14 Barakhamba Road"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="location.line2"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Suite / floor{" "}
                        <span className="font-normal text-muted-foreground">
                          (optional)
                        </span>
                      </FormLabel>
                      <FormControl>
                        <Input autoComplete="address-line2" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid gap-4 sm:grid-cols-3">
                  <FormField
                    control={form.control}
                    name="location.city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City</FormLabel>
                        <FormControl>
                          <Input autoComplete="address-level2" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="location.region"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State / region</FormLabel>
                        <FormControl>
                          <Input autoComplete="address-level1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="location.postalCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Postal code</FormLabel>
                        <FormControl>
                          <Input
                            autoComplete="postal-code"
                            className="font-mono"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid gap-4 border-t pt-6 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="supportEmail"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Support email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="people@company.com"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="supportPhone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Support phone</FormLabel>
                        <FormControl>
                          <Input
                            type="tel"
                            placeholder="+91 11 4050 6000"
                            className="font-mono"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </>
            ) : null}

            <div className="flex items-center justify-between border-t pt-6">
              <Button
                type="button"
                variant="ghost"
                disabled={step === 0 || pending}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                <ArrowLeftIcon data-icon="inline-start" />
                Back
              </Button>
              {isLast ? (
                <Button type="submit" disabled={pending}>
                  {pending ? <Loader2Icon className="animate-spin" /> : null}
                  Create workspace
                </Button>
              ) : (
                <Button type="button" onClick={next}>
                  Continue
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              )}
            </div>
          </form>
        </Form>
      </div>

      {/* Live preview */}
      <aside className="hidden lg:block">
        <p className="mb-3 text-xs font-medium text-muted-foreground">
          Card preview
        </p>
        <div className="overflow-hidden rounded-lg border bg-card">
          <div className="h-1.5" style={{ backgroundColor: accent }} />
          <div className="flex items-center gap-3 border-b p-4">
            <div className="flex size-9 items-center justify-center overflow-hidden rounded-md border bg-background">
              {values.logoData ? (
                // eslint-disable-next-line @next/next/no-img-element -- data URL preview
                <img
                  src={values.logoData}
                  alt=""
                  className="size-full object-contain"
                />
              ) : (
                <span
                  className="text-xs font-semibold"
                  style={{ color: accent }}
                >
                  {(values.name || "Co").slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {values.name || "Your company"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {values.industry ?? "Industry"}
              </p>
            </div>
          </div>
          <div className="space-y-1 p-4">
            <p className="font-semibold">Alex Morgan</p>
            <p className="text-sm text-muted-foreground">Head of Operations</p>
            <p className="pt-2 text-xs text-muted-foreground">
              {[values.location?.city, values.location?.country]
                .filter(Boolean)
                .join(", ") || "City, Country"}
            </p>
          </div>
          <div className="border-t p-4">
            <div
              className="rounded-md py-2 text-center text-sm font-medium"
              style={{ backgroundColor: accent, color: readableText(accent) }}
            >
              Save Contact
            </div>
          </div>
        </div>
        <p className="mt-3 font-mono text-[11px] text-muted-foreground">
          /{values.slug || "your-company"} · {accent.toUpperCase()}
        </p>
      </aside>
    </div>
  )
}

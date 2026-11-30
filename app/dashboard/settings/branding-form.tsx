"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import { ColorInput } from "@/components/forms/color-input"
import { ImageUpload } from "@/components/forms/image-upload"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useZodForm } from "@/hooks/use-zod-form"
import {
  brandingSettingsSchema,
  INDUSTRIES,
  type BrandingSettingsInput,
} from "@/lib/validation/company"

import { updateBrandingAction } from "./actions"

function FieldRow({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="grid gap-4 border-b py-6 first:pt-0 last:border-b-0 md:grid-cols-[260px_1fr]">
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="grid max-w-xl gap-4">{children}</div>
    </div>
  )
}

export function BrandingForm({
  defaults,
  slug,
  canEdit,
}: {
  defaults: BrandingSettingsInput
  slug: string
  canEdit: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const form = useZodForm(brandingSettingsSchema, {
    defaultValues: defaults,
    disabled: !canEdit,
  })

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await updateBrandingAction(values)
      if (!result.ok) {
        toast.error(result.error)
        for (const [key, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof BrandingSettingsInput, { message })
        }
        return
      }
      toast.success(result.message)
      form.reset(values)
      router.refresh()
    })
  })

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} noValidate className="rounded-lg border p-6">
        <FieldRow
          title="Company"
          description="Shown on cards, badges and in vCards as ORG."
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Company name</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-2">
            <span className="text-sm font-medium">Workspace URL</span>
            <Input value={slug} readOnly disabled className="font-mono" />
            <p className="text-xs text-muted-foreground">
              Can&apos;t be changed after setup.
            </p>
          </div>
          <FormField
            control={form.control}
            name="industry"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Industry</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!canEdit}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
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
        </FieldRow>
        <FieldRow
          title="Brand"
          description="Your logo and accent colour are used on Dynamic Cards and printed badges."
        >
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
                    disabled={!canEdit}
                    label="Upload logo"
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
                <FormLabel>Accent colour</FormLabel>
                <FormControl>
                  <ColorInput
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    disabled={!canEdit}
                    className="max-w-56"
                  />
                </FormControl>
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
                  <Input type="url" placeholder="https://" {...field} />
                </FormControl>
                <FormDescription>
                  Used as the vCard URL for employees who don&apos;t have their
                  own website.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </FieldRow>
        <FieldRow
          title="Support"
          description="Shown at the bottom of every Dynamic Card page."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="supportEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Support email</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} />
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
                    <Input type="tel" className="font-mono" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FieldRow>
        {canEdit ? (
          <div className="flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="ghost"
              disabled={pending || !form.formState.isDirty}
              onClick={() => form.reset(defaults)}
            >
              Discard
            </Button>
            <Button type="submit" disabled={pending || !form.formState.isDirty}>
              {pending ? <Loader2Icon className="animate-spin" /> : null}
              Save changes
            </Button>
          </div>
        ) : null}
      </form>
    </Form>
  )
}

"use client"

import { useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"

import {
  createEmployeeAction,
  updateEmployeeAction,
} from "@/app/dashboard/employees/actions"
import { CountryCodeSelect } from "@/components/forms/country-code-select"
import {
  CARD_TEMPLATE_IDS,
  CARD_TEMPLATES,
  isCardTemplate,
} from "@/lib/card-templates"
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
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useZodForm } from "@/hooks/use-zod-form"
import {
  EMPTY_EMPLOYEE,
  SOCIAL_FIELDS,
  employeeSchema,
  type EmployeeInput,
} from "@/lib/validation/people"

export type Option = { id: string; name: string }

export type EditableEmployee = {
  id: string
  employeeCode: string
  firstName: string
  lastName: string
  workEmail: string
  personalEmail: string | null
  mobileCountryCode: string | null
  mobileNumber: string | null
  workCountryCode: string | null
  workNumber: string | null
  designation: string
  departmentId: string | null
  officeLocationId: string | null
  website: string | null
  linkedinUrl: string | null
  xUrl: string | null
  instagramUrl: string | null
  facebookUrl: string | null
  youtubeUrl: string | null
  avatarData: string | null
  bio: string | null
  cardTemplate?: string | null
  isActive: boolean
}

function toFormValues(
  e: EditableEmployee | null,
  defaults: Partial<EmployeeInput>
): EmployeeInput {
  if (!e) return { ...EMPTY_EMPLOYEE, ...defaults }
  return {
    firstName: e.firstName,
    lastName: e.lastName,
    workEmail: e.workEmail,
    personalEmail: e.personalEmail ?? "",
    mobileCountryCode: e.mobileCountryCode ?? "",
    mobileNumber: e.mobileNumber ?? "",
    workCountryCode: e.workCountryCode ?? "",
    workNumber: e.workNumber ?? "",
    designation: e.designation,
    departmentId: e.departmentId ?? "",
    officeLocationId: e.officeLocationId ?? "",
    website: e.website ?? "",
    linkedinUrl: e.linkedinUrl ?? "",
    xUrl: e.xUrl ?? "",
    instagramUrl: e.instagramUrl ?? "",
    facebookUrl: e.facebookUrl ?? "",
    youtubeUrl: e.youtubeUrl ?? "",
    avatarData: e.avatarData ?? "",
    bio: e.bio ?? "",
    cardTemplate: isCardTemplate(e.cardTemplate) ? e.cardTemplate : "",
    isActive: e.isActive,
  }
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="grid gap-4">
      <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

export function EmployeeSheet({
  open,
  onOpenChange,
  employee,
  departments,
  locations,
  defaults = {},
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  employee: EditableEmployee | null
  departments: Option[]
  locations: Option[]
  defaults?: Partial<EmployeeInput>
  onSaved?: (result: { id: string }) => void
}) {
  const [pending, startTransition] = useTransition()
  const form = useZodForm(employeeSchema, {
    defaultValues: toFormValues(employee, defaults),
  })

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = employee
        ? await updateEmployeeAction(employee.id, values)
        : await createEmployeeAction(values)
      if (!result.ok) {
        toast.error(result.error)
        for (const [key, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof EmployeeInput, { message })
        }
        return
      }
      toast.success(result.message)
      onSaved?.({ id: employee?.id ?? (result.data as { id: string }).id })
      onOpenChange(false)
    })
  })

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <SheetHeader className="border-b">
          <SheetTitle>
            {employee
              ? `Edit ${employee.firstName} ${employee.lastName}`
              : "Add employee"}
          </SheetTitle>
          <SheetDescription>
            {employee ? (
              <span className="font-mono">{employee.employeeCode}</span>
            ) : (
              "An employee code, QR token and public card link are created automatically."
            )}
          </SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form
            onSubmit={onSubmit}
            className="flex min-h-0 flex-1 flex-col"
            noValidate
          >
            <ScrollArea className="min-h-0 flex-1">
              <div className="grid gap-8 p-4">
                <Section title="Identity">
                  <FormField
                    control={form.control}
                    name="avatarData"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Photo</FormLabel>
                        <FormControl>
                          <ImageUpload
                            value={field.value}
                            onChange={field.onChange}
                            maxSize={320}
                            format="image/jpeg"
                            square
                            shape="circle"
                            label="Upload photo"
                          />
                        </FormControl>
                        <FormDescription>
                          Embedded in the .vcf download. Never added to the QR
                          code.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="firstName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>First name</FormLabel>
                          <FormControl>
                            <Input autoComplete="off" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lastName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Last name</FormLabel>
                          <FormControl>
                            <Input autoComplete="off" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </Section>

                <Separator />

                <Section title="Role & office">
                  <FormField
                    control={form.control}
                    name="designation"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Designation / job title</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Senior Account Executive"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="departmentId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Department</FormLabel>
                          <Select
                            value={field.value || "none"}
                            onValueChange={(v) =>
                              field.onChange(v === "none" ? "" : v)
                            }
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Unassigned" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">Unassigned</SelectItem>
                              {departments.map((d) => (
                                <SelectItem key={d.id} value={d.id}>
                                  {d.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="officeLocationId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Office</FormLabel>
                          <Select
                            value={field.value || "none"}
                            onValueChange={(v) =>
                              field.onChange(v === "none" ? "" : v)
                            }
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="No office" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">
                                No office (remote)
                              </SelectItem>
                              {locations.map((l) => (
                                <SelectItem key={l.id} value={l.id}>
                                  {l.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Used for ADR;TYPE=WORK.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </Section>

                <Separator />

                <Section title="Contact">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="workEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Work email</FormLabel>
                          <FormControl>
                            <Input type="email" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="personalEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Personal email{" "}
                            <span className="font-normal text-muted-foreground">
                              (optional)
                            </span>
                          </FormLabel>
                          <FormControl>
                            <Input type="email" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2">
                      <FormLabel>Mobile</FormLabel>
                      <div className="flex gap-2">
                        <FormField
                          control={form.control}
                          name="mobileCountryCode"
                          render={({ field }) => (
                            <FormItem>
                              <CountryCodeSelect
                                value={field.value}
                                onChange={field.onChange}
                              />
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="mobileNumber"
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormControl>
                                <Input
                                  type="tel"
                                  placeholder="98100 12345"
                                  className="font-mono"
                                  aria-label="Mobile number"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <FormLabel>Work phone</FormLabel>
                      <div className="flex gap-2">
                        <FormField
                          control={form.control}
                          name="workCountryCode"
                          render={({ field }) => (
                            <FormItem>
                              <CountryCodeSelect
                                value={field.value}
                                onChange={field.onChange}
                              />
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="workNumber"
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormControl>
                                <Input
                                  type="tel"
                                  placeholder="11 4050 6000"
                                  className="font-mono"
                                  aria-label="Work phone number"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </div>
                </Section>

                <Separator />

                <Section title="Website, social & bio">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="website"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Website</FormLabel>
                          <FormControl>
                            <Input
                              type="url"
                              placeholder="https://"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {SOCIAL_FIELDS.map((social) => (
                      <FormField
                        key={social.key}
                        control={form.control}
                        name={social.key}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{social.label}</FormLabel>
                            <FormControl>
                              <Input
                                type="url"
                                placeholder={social.placeholder}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>
                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Short bio</FormLabel>
                        <FormControl>
                          <Textarea rows={3} maxLength={500} {...field} />
                        </FormControl>
                        <FormDescription>
                          Shown on the Dynamic Card and in the .vcf NOTE field.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="cardTemplate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Card design</FormLabel>
                        <Select
                          value={field.value || "default"}
                          onValueChange={(v) =>
                            field.onChange(v === "default" ? "" : v)
                          }
                        >
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Company default" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="default">
                              Company default
                            </SelectItem>
                            {CARD_TEMPLATE_IDS.map((id) => (
                              <SelectItem key={id} value={id}>
                                {CARD_TEMPLATES[id].name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Overrides the design set in Settings → Card design for
                          this person only.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </Section>

                <Separator />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border px-3 py-2.5">
                      <div className="grid gap-1">
                        <FormLabel>Active</FormLabel>
                        <FormDescription>
                          Inactive employees&apos; Dynamic Cards and .vcf links
                          stop working straight away.
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </ScrollArea>
            <SheetFooter className="flex-row justify-end border-t">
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
                {employee ? "Save changes" : "Add employee"}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  )
}

"use client"

import { useState, useTransition } from "react"
import { Loader2Icon, MailCheckIcon } from "lucide-react"

import { AuthField, AuthInput } from "@/components/auth/auth-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form"
import { useZodForm } from "@/hooks/use-zod-form"
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/validation/auth"

import { forgotPasswordAction } from "../actions"

export function ForgotPasswordForm() {
  const [pending, startTransition] = useTransition()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const form = useZodForm(forgotPasswordSchema, {
    defaultValues: { email: "" },
  })

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await forgotPasswordAction(values)
      if (!result.ok) {
        form.setError("root", { message: result.error })
        for (const [key, message] of Object.entries(result.fieldErrors ?? {}))
          form.setError(key as keyof ForgotPasswordInput, { message })
        return
      }
      setSentTo(values.email)
    })
  })

  if (sentTo) {
    return (
      <div className="mt-8 grid gap-4">
        <Alert className="border-brand-border bg-brand-subtle">
          <MailCheckIcon className="text-primary" />
          <AlertTitle>Check your inbox</AlertTitle>
          <AlertDescription>
            If an account exists for{" "}
            <span className="font-medium text-foreground">{sentTo}</span>, a
            reset link is on its way. It expires in 60 minutes and works once.
          </AlertDescription>
        </Alert>
        <Button
          type="button"
          variant="outline"
          className="h-12 rounded-lg text-[15px]"
          onClick={() => {
            form.reset({ email: sentTo })
            setSentTo(null)
          }}
        >
          Use a different email
        </Button>
      </div>
    )
  }

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="mt-8 grid gap-4" noValidate>
        {form.formState.errors.root?.message ? (
          <Alert variant="destructive">
            <AlertDescription>
              {form.formState.errors.root.message}
            </AlertDescription>
          </Alert>
        ) : null}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <AuthField label="Email">
                <FormControl>
                  <AuthInput
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    {...field}
                  />
                </FormControl>
              </AuthField>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          disabled={pending}
          className="mt-2 h-12 rounded-lg text-[15px] font-semibold"
        >
          {pending ? <Loader2Icon className="animate-spin" /> : null}
          Send reset link
        </Button>
      </form>
    </Form>
  )
}

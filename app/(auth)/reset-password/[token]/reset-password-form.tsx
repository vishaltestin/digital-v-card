"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon } from "lucide-react"

import { AuthField, PasswordInput } from "@/components/auth/auth-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form"
import { useZodForm } from "@/hooks/use-zod-form"
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/lib/validation/auth"

import { resetPasswordAction } from "../../actions"

export function ResetPasswordForm({
  token,
  email,
}: {
  token: string
  email: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const form = useZodForm(resetPasswordSchema, {
    defaultValues: { password: "", confirm: "" },
  })

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await resetPasswordAction(token, values)
      if (!result.ok) {
        form.setError("root", { message: result.error })
        for (const [key, message] of Object.entries(result.fieldErrors ?? {}))
          form.setError(key as keyof ResetPasswordInput, { message })
        return
      }
      router.replace(
        `/sign-in?reset=1&email=${encodeURIComponent(result.data.email)}`
      )
    })
  })

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="mt-8 grid gap-4" noValidate>
        {/* Lets password managers attach the new password to the right account. */}
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={email}
          readOnly
          hidden
        />
        <p className="text-center text-sm text-muted-foreground">
          Account <span className="font-mono text-foreground">{email}</span>
        </p>
        {form.formState.errors.root?.message ? (
          <Alert variant="destructive">
            <AlertDescription>
              {form.formState.errors.root.message}
            </AlertDescription>
          </Alert>
        ) : null}
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <AuthField label="New password">
                <FormControl>
                  <PasswordInput autoComplete="new-password" {...field} />
                </FormControl>
              </AuthField>
              <FormDescription className="px-1">
                At least 10 characters with a letter and a number.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirm"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <AuthField label="Confirm new password">
                <FormControl>
                  <PasswordInput autoComplete="new-password" {...field} />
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
          Update password
        </Button>
      </form>
    </Form>
  )
}

"use client"

import { useTransition } from "react"
import { Loader2Icon } from "lucide-react"

import {
  AuthField,
  AuthInput,
  PasswordInput,
} from "@/components/auth/auth-field"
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
import { signUpSchema, type SignUpInput } from "@/lib/validation/auth"

import { signUpAction } from "../actions"

export function SignUpForm({
  next,
  defaultEmail,
}: {
  next?: string
  defaultEmail?: string
}) {
  const [pending, startTransition] = useTransition()
  const form = useZodForm(signUpSchema, {
    defaultValues: { name: "", email: defaultEmail ?? "", password: "" },
  })

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await signUpAction(values, next)
      if (!result.ok) {
        form.setError("root", { message: result.error })
        for (const [key, message] of Object.entries(result.fieldErrors ?? {})) {
          form.setError(key as keyof SignUpInput, { message })
        }
      }
    })
  })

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
          name="name"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <AuthField label="Full name">
                <FormControl>
                  <AuthInput
                    autoComplete="name"
                    placeholder="Priya Sharma"
                    {...field}
                  />
                </FormControl>
              </AuthField>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <AuthField label="Work email">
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
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <AuthField label="Password">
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
        <Button
          type="submit"
          disabled={pending}
          className="mt-2 h-12 rounded-lg text-[15px] font-semibold"
        >
          {pending ? <Loader2Icon className="animate-spin" /> : null}
          Sign Up
        </Button>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          After signing up you&apos;ll name your company workspace and add your
          first employees.
        </p>
      </form>
    </Form>
  )
}

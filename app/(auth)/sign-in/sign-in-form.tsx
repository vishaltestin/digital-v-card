"use client"

import { useTransition } from "react"
import Link from "next/link"
import { Loader2Icon } from "lucide-react"

import {
  AuthField,
  AuthInput,
  PasswordInput,
} from "@/components/auth/auth-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { useZodForm } from "@/hooks/use-zod-form"
import { signInSchema } from "@/lib/validation/auth"

import { signInAction } from "../actions"

export function SignInForm({
  next,
  defaultEmail,
}: {
  next?: string
  defaultEmail?: string
}) {
  const [pending, startTransition] = useTransition()
  const form = useZodForm(signInSchema, {
    defaultValues: { email: defaultEmail ?? "", password: "", remember: true },
  })

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await signInAction(values, next)
      if (!result.ok) form.setError("root", { message: result.error })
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
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <AuthField label="Password">
                <FormControl>
                  <PasswordInput autoComplete="current-password" {...field} />
                </FormControl>
              </AuthField>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="-mt-1 flex items-center justify-between gap-4">
          <FormField
            control={form.control}
            name="remember"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center gap-2">
                <FormControl>
                  <Checkbox
                    checked={field.value ?? false}
                    onCheckedChange={(v) => field.onChange(v === true)}
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                  />
                </FormControl>
                <FormLabel className="cursor-pointer text-[15px] font-normal text-foreground">
                  Remember me
                </FormLabel>
              </FormItem>
            )}
          />
          <Link
            href="/forgot-password"
            className="rounded-sm text-[15px] font-medium underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Forgot Password?
          </Link>
        </div>
        <Button
          type="submit"
          disabled={pending}
          className="mt-2 h-12 rounded-lg text-[15px] font-semibold"
        >
          {pending ? <Loader2Icon className="animate-spin" /> : null}
          Login
        </Button>
      </form>
    </Form>
  )
}

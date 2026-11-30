"use client"

import { useTransition } from "react"
import { Loader2Icon } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { useZodForm } from "@/hooks/use-zod-form"
import { signInSchema } from "@/lib/validation/auth"

import { signInAction } from "../actions"

export function SignInForm({ next }: { next?: string }) {
  const [pending, startTransition] = useTransition()
  const form = useZodForm(signInSchema, {
    defaultValues: { email: "", password: "" },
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
            <FormItem>
              <FormLabel>Work email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="current-password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={pending} className="mt-2">
          {pending ? <Loader2Icon className="animate-spin" /> : null}
          Sign in
        </Button>
      </form>
    </Form>
  )
}

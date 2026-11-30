"use client"

import { useTransition } from "react"
import { Loader2Icon } from "lucide-react"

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
import { useZodForm } from "@/hooks/use-zod-form"
import { signUpSchema, type SignUpInput } from "@/lib/validation/auth"

import { signUpAction } from "../actions"

export function SignUpForm({ next }: { next?: string }) {
  const [pending, startTransition] = useTransition()
  const form = useZodForm(signUpSchema, {
    defaultValues: { name: "", email: "", password: "" },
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
            <FormItem>
              <FormLabel>Full name</FormLabel>
              <FormControl>
                <Input
                  autoComplete="name"
                  placeholder="Priya Sharma"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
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
                <Input type="password" autoComplete="new-password" {...field} />
              </FormControl>
              <FormDescription>
                At least 10 characters with a letter and a number.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={pending} className="mt-2">
          {pending ? <Loader2Icon className="animate-spin" /> : null}
          Create account
        </Button>
      </form>
    </Form>
  )
}

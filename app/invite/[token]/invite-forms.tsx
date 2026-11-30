"use client"

import { useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"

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
import { acceptInviteSchema } from "@/lib/validation/auth"

import { acceptWithNewAccountAction, joinAsCurrentUserAction } from "./actions"

export function JoinButton({
  token,
  companyName,
}: {
  token: string
  companyName: string
}) {
  const [pending, startTransition] = useTransition()
  return (
    <Button
      className="w-full"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await joinAsCurrentUserAction(token)
          if (result && !result.ok) toast.error(result.error)
        })
      }
    >
      {pending ? <Loader2Icon className="animate-spin" /> : null}
      Join {companyName}
    </Button>
  )
}

export function AcceptInviteForm({ token }: { token: string }) {
  const [pending, startTransition] = useTransition()
  const form = useZodForm(acceptInviteSchema, {
    defaultValues: { name: "", password: "" },
  })
  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await acceptWithNewAccountAction(token, values)
      if (result && !result.ok) toast.error(result.error)
    })
  })
  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className="grid gap-4" noValidate>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full name</FormLabel>
              <FormControl>
                <Input autoComplete="name" {...field} />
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
              <FormLabel>Choose a password</FormLabel>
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
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" /> : null}
          Create account &amp; join
        </Button>
      </form>
    </Form>
  )
}

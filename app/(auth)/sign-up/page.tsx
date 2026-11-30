import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"

import { auth } from "@/auth"

import { SignUpForm } from "./sign-up-form"

export const metadata: Metadata = { title: "Create account" }

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const session = await auth()
  if (session?.user) redirect("/dashboard")
  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">
        Create your account
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Already have one?{" "}
        <Link
          href={next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"}
          className="text-foreground underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
      <SignUpForm next={next} />
    </div>
  )
}

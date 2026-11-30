import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"

import { auth } from "@/auth"

import { SignInForm } from "./sign-in-form"

export const metadata: Metadata = { title: "Sign in" }

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const session = await auth()
  if (session?.user)
    redirect(
      next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard"
    )
  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight">
        Sign in to Digital Fueled
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        No account yet?{" "}
        <Link
          href={next ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up"}
          className="text-foreground underline underline-offset-4"
        >
          Create one
        </Link>
      </p>
      <SignInForm next={next} />
    </div>
  )
}

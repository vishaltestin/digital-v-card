import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"

import { auth } from "@/auth"
import { AUTH_LINK, AuthHeading } from "@/components/auth/auth-heading"

import { SignUpForm } from "./sign-up-form"

export const metadata: Metadata = { title: "Create account" }

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; email?: string }>
}) {
  const { next, email } = await searchParams
  const session = await auth()
  if (session?.user) redirect("/dashboard")
  return (
    <div>
      <AuthHeading
        title="Create Account"
        subtitle="Set up digital business cards for your whole team"
      />
      <SignUpForm next={next} defaultEmail={email?.slice(0, 191)} />
      <p className="mt-6 text-center text-[15px] text-foreground">
        Already have an account?{" "}
        <Link
          href={next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"}
          className={AUTH_LINK}
        >
          Sign In
        </Link>
      </p>
    </div>
  )
}

import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { CircleCheckIcon } from "lucide-react"

import { auth } from "@/auth"
import { AUTH_LINK, AuthHeading } from "@/components/auth/auth-heading"
import { Alert, AlertDescription } from "@/components/ui/alert"

import { SignInForm } from "./sign-in-form"

export const metadata: Metadata = { title: "Sign in" }

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string; email?: string }>
}) {
  const { next, reset, email } = await searchParams
  const session = await auth()
  if (session?.user)
    redirect(
      next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard"
    )
  return (
    <div>
      <AuthHeading
        title="Welcome Back"
        subtitle="Sign in to manage your team's digital cards"
      />
      {reset === "1" ? (
        <Alert className="mt-6 border-success-border bg-success-subtle">
          <CircleCheckIcon className="text-success" />
          <AlertDescription className="text-foreground">
            Password updated. Sign in with your new password.
          </AlertDescription>
        </Alert>
      ) : null}
      <SignInForm next={next} defaultEmail={email?.slice(0, 191)} />
      <p className="mt-6 text-center text-[15px] text-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href={next ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up"}
          className={AUTH_LINK}
        >
          Sign Up
        </Link>
      </p>
    </div>
  )
}

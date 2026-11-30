import type { Metadata } from "next"
import Link from "next/link"

import { AUTH_LINK, AuthHeading } from "@/components/auth/auth-heading"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { findResetToken } from "@/lib/services/password-reset"

import { ResetPasswordForm } from "./reset-password-form"

export const metadata: Metadata = {
  title: "Choose a new password",
  referrer: "no-referrer",
}

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const live = await findResetToken(token)

  if (!live) {
    return (
      <div>
        <AuthHeading
          title="Link Expired"
          subtitle="This reset link is invalid, expired or already used"
        />
        <Alert variant="destructive" className="mt-8">
          <AlertTitle>Can&apos;t use this link</AlertTitle>
          <AlertDescription>
            Reset links last 60 minutes and work once. Request a fresh one and
            use the newest email.
          </AlertDescription>
        </Alert>
        <Button asChild className="mt-4 h-12 w-full rounded-lg text-[15px]">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
        <p className="mt-6 text-center text-[15px]">
          <Link href="/sign-in" className={AUTH_LINK}>
            Back to Login
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div>
      <AuthHeading
        title="New Password"
        subtitle="Choose a new password for your account"
      />
      <ResetPasswordForm token={token} email={live.email} />
      <p className="mt-6 text-center text-[15px] text-foreground">
        Changed your mind?{" "}
        <Link href="/sign-in" className={AUTH_LINK}>
          Back to Login
        </Link>
      </p>
    </div>
  )
}

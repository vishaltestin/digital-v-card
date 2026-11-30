import type { Metadata } from "next"
import Link from "next/link"

import { AUTH_LINK, AuthHeading } from "@/components/auth/auth-heading"

import { ForgotPasswordForm } from "./forgot-password-form"

export const metadata: Metadata = { title: "Forgot password" }

export default function ForgotPasswordPage() {
  return (
    <div>
      <AuthHeading
        title="Forgot Password?"
        subtitle="Enter your email and we'll send you a reset link"
      />
      <ForgotPasswordForm />
      <p className="mt-6 text-center text-[15px] text-foreground">
        Remembered it?{" "}
        <Link href="/sign-in" className={AUTH_LINK}>
          Back to Login
        </Link>
      </p>
    </div>
  )
}

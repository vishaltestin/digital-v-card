import type { Metadata } from "next"
import Link from "next/link"

import { BrandLogo } from "@/components/brand"
import { prisma } from "@/lib/db"
import { requireUser } from "@/lib/session"

import { OnboardingWizard } from "./onboarding-wizard"

export const metadata: Metadata = { title: "Set up your workspace" }

export default async function OnboardingPage() {
  const user = await requireUser()
  const memberships = await prisma.membership.count({
    where: { userId: user.id },
  })
  return (
    <div className="min-h-svh">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <BrandLogo href={memberships ? "/dashboard" : "/"} />
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="hidden sm:inline">{user.email}</span>
            {memberships ? (
              <Link
                href="/dashboard"
                className="text-foreground underline underline-offset-4"
              >
                Back to dashboard
              </Link>
            ) : null}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">
        <OnboardingWizard userName={user.name} />
      </main>
    </div>
  )
}

import type { Metadata } from "next"
import Link from "next/link"

import { BrandLogo } from "@/components/brand"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { prisma } from "@/lib/db"
import { ROLE_LABELS, type Role } from "@/lib/rbac"
import { getInvitation } from "@/lib/services/company"
import { getCurrentUser } from "@/lib/session"

import { AcceptInviteForm, JoinButton } from "./invite-forms"

export const metadata: Metadata = { title: "Accept invitation" }

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const [invitation, user] = await Promise.all([
    getInvitation(token),
    getCurrentUser(),
  ])
  const existingAccount = invitation
    ? await prisma.user.findUnique({
        where: { email: invitation.email },
        select: { id: true },
      })
    : null

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-5xl items-center px-6">
          <BrandLogo />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          {!invitation ? (
            <Alert variant="destructive">
              <AlertTitle>Invitation not available</AlertTitle>
              <AlertDescription>
                This link is invalid, has expired or has already been used. Ask
                your admin for a new one.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
                Invitation
              </p>
              <h1 className="mt-2 text-xl font-semibold tracking-tight">
                Join {invitation.company.name}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                As{" "}
                <span className="text-foreground">
                  {ROLE_LABELS[invitation.role as Role]}
                </span>{" "}
                · <span className="font-mono">{invitation.email}</span>
              </p>
              <div className="mt-8">
                {user ? (
                  user.email.toLowerCase() ===
                  invitation.email.toLowerCase() ? (
                    <JoinButton
                      token={token}
                      companyName={invitation.company.name}
                    />
                  ) : (
                    <Alert>
                      <AlertTitle>Signed in as {user.email}</AlertTitle>
                      <AlertDescription>
                        This invitation is for {invitation.email}. Sign out and
                        sign in with that address to accept it.
                      </AlertDescription>
                    </Alert>
                  )
                ) : existingAccount ? (
                  <div className="grid gap-3">
                    <p className="text-sm text-muted-foreground">
                      You already have a Digital Fueled account. Sign in to
                      accept.
                    </p>
                    <Button asChild>
                      <Link
                        href={`/sign-in?next=${encodeURIComponent(`/invite/${token}`)}`}
                      >
                        Sign in to accept
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <AcceptInviteForm token={token} />
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { signOut } from "@/auth"
import { prisma } from "@/lib/db"
import { ACTIVE_COMPANY_COOKIE, getCurrentUser } from "@/lib/session"

export async function signOutAction() {
  await signOut({ redirectTo: "/" })
}

export async function switchCompanyAction(companyId: string) {
  const user = await getCurrentUser()
  if (!user) redirect("/sign-in")
  const membership = await prisma.membership.findUnique({
    where: { userId_companyId: { userId: user.id, companyId } },
  })
  if (!membership)
    return {
      ok: false as const,
      error: "You are not a member of that workspace",
    }
  const store = await cookies()
  store.set(ACTIVE_COMPANY_COOKIE, companyId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  redirect("/dashboard")
}

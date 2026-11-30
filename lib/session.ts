import "server-only"

import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import { cache } from "react"

import { auth } from "@/auth"
import { prisma } from "@/lib/db"
import { clientIp } from "@/lib/rate-limit"
import { can, ForbiddenError, type Permission, type Role } from "@/lib/rbac"
import type { ActorContext } from "@/lib/services/context"

export const ACTIVE_COMPANY_COOKIE = "cardline_company"

export const getCurrentUser = cache(async () => {
  const session = await auth()
  const id = session?.user?.id
  if (!id) return null
  return prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true },
  })
})

export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) redirect("/sign-in")
  return user
}

const loadWorkspace = cache(async () => {
  const user = await getCurrentUser()
  if (!user) return null
  const memberships = await prisma.membership.findMany({
    where: { userId: user.id },
    include: {
      company: {
        select: {
          id: true,
          name: true,
          slug: true,
          logoData: true,
          accentColor: true,
          onboardedAt: true,
          qrDefaults: true,
          cardFields: true,
          cardTemplate: true,
          website: true,
          industry: true,
          supportEmail: true,
          supportPhone: true,
          customDomain: true,
          customDomainToken: true,
          customDomainVerifiedAt: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  })
  const store = await cookies()
  const preferred = store.get(ACTIVE_COMPANY_COOKIE)?.value
  const active =
    memberships.find((m) => m.companyId === preferred) ?? memberships[0] ?? null
  return { user, memberships, active }
})

export type Workspace = {
  user: { id: string; name: string; email: string }
  company: NonNullable<
    Awaited<ReturnType<typeof loadWorkspace>>
  >["memberships"][number]["company"]
  role: Role
  memberships: Array<{
    companyId: string
    name: string
    logoData: string | null
    role: Role
  }>
  can: (permission: Permission) => boolean
}

/** Resolve the active company workspace for a page; redirects when signed out or not onboarded. */
export async function requireWorkspace(
  permission?: Permission
): Promise<Workspace> {
  const state = await loadWorkspace()
  if (!state) redirect("/sign-in")
  if (!state.active) redirect("/onboarding")
  const role = state.active.role as Role
  if (permission && !can(role, permission)) redirect("/dashboard?denied=1")
  return {
    user: state.user,
    company: state.active.company,
    role,
    memberships: state.memberships.map((m) => ({
      companyId: m.companyId,
      name: m.company.name,
      logoData: m.company.logoData,
      role: m.role as Role,
    })),
    can: (p) => can(role, p),
  }
}

/** Actor context for server actions / route handlers. Throws instead of redirecting. */
export async function getActor(
  permission?: Permission
): Promise<ActorContext & { workspace: Workspace }> {
  const state = await loadWorkspace()
  if (!state?.active) throw new ForbiddenError(permission ?? "workspace:view")
  const role = state.active.role as Role
  if (permission && !can(role, permission)) throw new ForbiddenError(permission)
  const h = await headers()
  const workspace: Workspace = {
    user: state.user,
    company: state.active.company,
    role,
    memberships: [],
    can: (p) => can(role, p),
  }
  return {
    userId: state.user.id,
    companyId: state.active.companyId,
    role,
    ip: clientIp(h),
    workspace,
  }
}

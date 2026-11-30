import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { resolveCardTemplate } from "@/lib/card-templates"
import { appHost, appUrl, cardBaseUrl } from "@/lib/env"
import { prisma } from "@/lib/db"
import { listLocations, listTeam } from "@/lib/services/company"
import { requireWorkspace } from "@/lib/session"
import {
  parseCardFields,
  parseQrDefaults,
  type BrandingSettingsInput,
} from "@/lib/validation/company"

import { SettingsTabs } from "./settings-tabs"

export const metadata: Metadata = { title: "Company settings" }

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab } = await searchParams
  const ws = await requireWorkspace()
  const [locations, team, sample, overrides] = await Promise.all([
    listLocations(ws.company.id),
    listTeam(ws.company.id),
    prisma.employee.findFirst({
      where: { companyId: ws.company.id, isActive: true },
      orderBy: { createdAt: "asc" },
      select: { cardSlug: true },
    }),
    prisma.employee.count({
      where: { companyId: ws.company.id, cardTemplate: { not: null } },
    }),
  ])
  const canEdit = ws.can("company:update")

  return (
    <>
      <PageHeader
        crumbs={[
          { label: ws.company.name, href: "/dashboard" },
          { label: "Settings" },
        ]}
        title="Company settings"
        description="Branding, office locations, card design, the QR template, custom domain and team access."
      />
      <div className="grid gap-4 p-6">
        {!canEdit ? (
          <Alert>
            <AlertTitle>Read-only</AlertTitle>
            <AlertDescription>
              Only Company Admins can change workspace settings.
            </AlertDescription>
          </Alert>
        ) : null}
        <SettingsTabs
          initialTab={tab ?? "general"}
          canEdit={canEdit}
          canManageTeam={ws.can("team:manage")}
          currentUserId={ws.user.id}
          baseUrl={cardBaseUrl(ws.company)}
          appBaseUrl={appUrl()}
          appHost={appHost()}
          sampleSlug={sample?.cardSlug ?? null}
          domain={{
            domain: ws.company.customDomain,
            token: ws.company.customDomainToken,
            verifiedAt:
              ws.company.customDomainVerifiedAt?.toISOString() ?? null,
          }}
          company={{
            slug: ws.company.slug,
            logoData: ws.company.logoData,
            accentColor: ws.company.accentColor,
          }}
          branding={
            {
              name: ws.company.name,
              industry: ws.company
                .industry as BrandingSettingsInput["industry"],
              logoData: ws.company.logoData ?? "",
              website: ws.company.website ?? "",
              accentColor: ws.company.accentColor,
              supportEmail: ws.company.supportEmail ?? "",
              supportPhone: ws.company.supportPhone ?? "",
            } satisfies BrandingSettingsInput
          }
          template={{
            qrDefaults: parseQrDefaults(ws.company.qrDefaults),
            cardFields: parseCardFields(ws.company.cardFields),
          }}
          design={{
            current: resolveCardTemplate(null, ws.company.cardTemplate),
            overrides,
          }}
          locations={locations.map((l) => ({
            id: l.id,
            name: l.name,
            line1: l.line1,
            line2: l.line2 ?? "",
            city: l.city,
            region: l.region ?? "",
            postalCode: l.postalCode ?? "",
            country: l.country,
            isPrimary: l.isPrimary,
            employees: l._count.employees,
          }))}
          members={team.members.map((m) => ({
            id: m.id,
            role: m.role,
            userId: m.user.id,
            name: m.user.name,
            email: m.user.email,
            createdAt: m.createdAt.toISOString(),
          }))}
          invitations={team.invitations.map((i) => ({
            id: i.id,
            email: i.email,
            role: i.role,
            token: i.token,
            expiresAt: i.expiresAt.toISOString(),
          }))}
        />
      </div>
    </>
  )
}

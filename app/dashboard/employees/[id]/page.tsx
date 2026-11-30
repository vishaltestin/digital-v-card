import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { PageHeader } from "@/components/dashboard/page-header"
import { CardLinks } from "@/components/card/card-links"
import { SocialIcon, type SocialKind } from "@/components/card/social-icon"
import { QrStudio } from "@/components/qr/qr-studio"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { prisma } from "@/lib/db"
import { cardBaseUrl } from "@/lib/env"
import { formatDateTime, formatNumber, relativeTime } from "@/lib/format"
import { employeeScanStats } from "@/lib/services/analytics"
import { getEmployee } from "@/lib/services/employees"
import { requireWorkspace } from "@/lib/session"
import { composePhone } from "@/lib/vcard"

import { EmployeeActions } from "./employee-actions"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const ws = await requireWorkspace()
  const e = await prisma.employee.findFirst({
    where: { id, companyId: ws.company.id },
    select: { firstName: true, lastName: true },
  })
  return { title: e ? `${e.firstName} ${e.lastName}` : "Employee" }
}

function Row({
  label,
  children,
  mono,
}: {
  label: string
  children: React.ReactNode
  mono?: boolean
}) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-4 px-4 py-2.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={
          mono
            ? "min-w-0 font-mono text-xs leading-5 break-all"
            : "min-w-0 break-words"
        }
      >
        {children ?? <span className="text-muted-foreground">—</span>}
      </dd>
    </div>
  )
}

export default async function EmployeePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const ws = await requireWorkspace()
  const employee = await getEmployee(ws.company.id, id)
  if (!employee) notFound()
  const [stats, departments, locations] = await Promise.all([
    employeeScanStats(ws.company.id, employee.id),
    prisma.department.findMany({
      where: { companyId: ws.company.id, archivedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.officeLocation.findMany({
      where: { companyId: ws.company.id },
      select: { id: true, name: true },
      orderBy: [{ isPrimary: "desc" }, { name: "asc" }],
    }),
  ])
  const mobile = composePhone(employee.mobileCountryCode, employee.mobileNumber)
  const work = composePhone(employee.workCountryCode, employee.workNumber)
  const loc = employee.officeLocation
  const now = new Date()
  const base = cardBaseUrl(ws.company)
  const socials: Array<[SocialKind, string, string | null]> = [
    ["linkedin", "LinkedIn", employee.linkedinUrl],
    ["x", "X", employee.xUrl],
    ["instagram", "Instagram", employee.instagramUrl],
    ["facebook", "Facebook", employee.facebookUrl],
    ["youtube", "YouTube", employee.youtubeUrl],
  ]

  return (
    <>
      <PageHeader
        crumbs={[
          { label: ws.company.name, href: "/dashboard" },
          { label: "Employees", href: "/dashboard/employees" },
          { label: `${employee.firstName} ${employee.lastName}` },
        ]}
        title={`${employee.firstName} ${employee.lastName}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{employee.employeeCode}</span>
            <span>·</span>
            <span>{employee.designation}</span>
            {employee.isActive ? (
              <Badge variant="success" className="gap-1.5">
                <span className="size-1.5 rounded-full bg-success" />
                Active
              </Badge>
            ) : (
              <Badge variant="neutral" className="gap-1.5">
                <span className="size-1.5 rounded-full bg-muted-foreground" />
                Inactive
              </Badge>
            )}
          </span>
        }
        actions={
          <EmployeeActions
            employee={employee}
            departments={departments}
            locations={locations}
            canWrite={ws.can("employee:write")}
          />
        }
      />

      <div className="grid gap-6 p-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="grid content-start gap-6">
          <section className="rounded-lg border">
            <div className="flex items-center gap-4 border-b p-4">
              <Avatar className="size-14">
                {employee.avatarData ? (
                  <AvatarImage src={employee.avatarData} alt="" />
                ) : null}
                <AvatarFallback>
                  {employee.firstName[0]}
                  {employee.lastName[0]}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {employee.firstName} {employee.lastName}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {employee.designation}
                  {employee.department ? ` · ${employee.department.name}` : ""}
                </p>
              </div>
            </div>
            <dl className="divide-y">
              <Row label="Work email" mono>
                <a
                  href={`mailto:${employee.workEmail}`}
                  className="hover:underline"
                >
                  {employee.workEmail}
                </a>
              </Row>
              <Row label="Personal email" mono>
                {employee.personalEmail}
              </Row>
              <Row label="Mobile" mono>
                {mobile}
              </Row>
              <Row label="Work phone" mono>
                {work}
              </Row>
              <Row label="Department">
                {employee.department ? (
                  <span>
                    {employee.department.name}{" "}
                    <span className="font-mono text-xs text-muted-foreground">
                      {employee.department.code}
                    </span>
                  </span>
                ) : null}
              </Row>
              <Row label="Office">
                {loc ? (
                  <span>
                    {loc.name}
                    <span className="block text-xs text-muted-foreground">
                      {[
                        loc.line1,
                        loc.line2,
                        loc.city,
                        loc.region,
                        loc.postalCode,
                        loc.country,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </span>
                ) : null}
              </Row>
              <Row label="Website" mono>
                {employee.website ? (
                  <a
                    href={employee.website}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline"
                  >
                    {employee.website}
                  </a>
                ) : null}
              </Row>
              <Row label="Social">
                {socials.some(([, , url]) => url) ? (
                  <span className="flex flex-wrap gap-1.5">
                    {socials
                      .filter(([, , url]) => url)
                      .map(([kind, label, url]) => (
                        <a
                          key={kind}
                          href={url as string}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-6 items-center gap-1.5 rounded-md border px-2 text-xs hover:bg-subtle"
                        >
                          <SocialIcon kind={kind} className="size-3.5" />
                          {label}
                        </a>
                      ))}
                  </span>
                ) : null}
              </Row>
              <Row label="Bio">{employee.bio}</Row>
              <Row label="Created">{formatDateTime(employee.createdAt)}</Row>
              {employee.deactivatedAt ? (
                <Row label="Deactivated">
                  {formatDateTime(employee.deactivatedAt)}
                </Row>
              ) : null}
            </dl>
          </section>

          <section className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border bg-border">
            {[
              ["Card scans", formatNumber(stats.views)],
              ["Contact saves", formatNumber(stats.saves)],
              [
                "Last activity",
                stats.lastEventAt ? relativeTime(stats.lastEventAt, now) : "—",
              ],
              ["Scans via QR", formatNumber(stats.channels.qr)],
              ["Scans via NFC", formatNumber(stats.channels.nfc)],
              ["Scans via link", formatNumber(stats.channels.link)],
            ].map(([label, value]) => (
              <div key={label} className="bg-card px-4 py-3">
                <p className="text-2xs tracking-[0.06em] text-muted-foreground uppercase">
                  {label}
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {value}
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-lg border bg-card">
            <div className="border-b px-4 py-3">
              <h2 className="text-sm font-semibold">Share & NFC</h2>
              <p className="text-xs text-muted-foreground">
                Links for email signatures, WhatsApp and NFC business cards.
              </p>
            </div>
            <CardLinks
              cardUrl={`${base}/c/${employee.cardSlug}`}
              shortUrl={`${base}/${employee.cardSlug}`}
              nfcUrl={`${base}/c/${employee.cardSlug}?src=nfc`}
              disabled={!employee.isActive}
            />
          </section>

          <section className="rounded-lg border">
            <dl className="divide-y">
              <Row label="QR token" mono>
                {employee.qrToken}
              </Row>
              <Row label="Public slug" mono>
                {employee.cardSlug}
              </Row>
              <Row label="QR revision" mono>
                {`rev ${employee.qrVersion} · updated ${relativeTime(employee.qrUpdatedAt, now)}`}
              </Row>
            </dl>
          </section>
        </div>

        <section className="rounded-lg border">
          <div className="border-b px-4 py-3">
            <h2 className="text-sm font-medium">QR studio</h2>
            <p className="text-xs text-muted-foreground">
              Generated live from the current profile. Any change to card
              details updates the code.
            </p>
          </div>
          <div className="p-4">
            <QrStudio
              employee={employee}
              company={{
                name: ws.company.name,
                website: ws.company.website,
                cardFields: ws.company.cardFields,
                logoData: ws.company.logoData,
                qrDefaults: ws.company.qrDefaults,
              }}
              baseUrl={cardBaseUrl(ws.company)}
            />
          </div>
        </section>
      </div>
    </>
  )
}

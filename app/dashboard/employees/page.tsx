import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { prisma } from "@/lib/db"
import { cardBaseUrl } from "@/lib/env"
import { listEmployees } from "@/lib/services/employees"
import { requireWorkspace } from "@/lib/session"

import { EmployeesView } from "./employees-view"

export const metadata: Metadata = { title: "Employees" }

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{
    department?: string
    status?: string
    q?: string
    new?: string
  }>
}) {
  const sp = await searchParams
  const ws = await requireWorkspace()
  const [employees, departments, locations] = await Promise.all([
    listEmployees(ws.company.id),
    prisma.department.findMany({
      where: { companyId: ws.company.id, archivedAt: null },
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.officeLocation.findMany({
      where: { companyId: ws.company.id },
      select: { id: true, name: true, isPrimary: true },
      orderBy: [{ isPrimary: "desc" }, { name: "asc" }],
    }),
  ])
  const primary = locations.find((l) => l.isPrimary)

  return (
    <>
      <PageHeader
        crumbs={[
          { label: ws.company.name, href: "/dashboard" },
          { label: "Employees" },
        ]}
        title="Employee directory"
        description="Every employee gets a unique QR token and public card the moment they are created."
      />
      <div className="p-6">
        <EmployeesView
          employees={employees}
          departments={departments}
          locations={locations}
          defaultLocationId={primary?.id ?? ""}
          company={{
            name: ws.company.name,
            website: ws.company.website,
            cardFields: ws.company.cardFields,
            logoData: ws.company.logoData,
            qrDefaults: ws.company.qrDefaults,
          }}
          baseUrl={cardBaseUrl(ws.company)}
          permissions={{
            write: ws.can("employee:write"),
            import: ws.can("employee:import"),
            export: ws.can("employee:export"),
          }}
          initial={{
            department: sp.department ?? "all",
            status:
              sp.status === "active" || sp.status === "inactive"
                ? sp.status
                : "all",
            q: sp.q ?? "",
            openNew: sp.new === "1",
          }}
        />
      </div>
    </>
  )
}

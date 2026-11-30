import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { prisma } from "@/lib/db"
import { listDepartments } from "@/lib/services/departments"
import { requireWorkspace } from "@/lib/session"

import { DepartmentsView } from "./departments-view"

export const metadata: Metadata = { title: "Departments" }

export default async function DepartmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const { new: openNew } = await searchParams
  const ws = await requireWorkspace()
  const [departments, people] = await Promise.all([
    listDepartments(ws.company.id, { includeArchived: true }),
    prisma.employee.findMany({
      where: { companyId: ws.company.id, isActive: true },
      select: { id: true, firstName: true, lastName: true, designation: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    }),
  ])
  return (
    <>
      <PageHeader
        crumbs={[
          { label: ws.company.name, href: "/dashboard" },
          { label: "Departments" },
        ]}
        title="Departments"
        description="Group employees, assign department heads and track live headcount."
      />
      <div className="p-6">
        <DepartmentsView
          departments={departments.map((d) => ({
            ...d,
            archivedAt: d.archivedAt?.toISOString() ?? null,
            createdAt: d.createdAt.toISOString(),
          }))}
          people={people}
          canWrite={ws.can("department:write")}
          openNew={openNew === "1"}
        />
      </div>
    </>
  )
}

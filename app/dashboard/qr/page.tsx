import type { Metadata } from "next"

import { PageHeader } from "@/components/dashboard/page-header"
import { prisma } from "@/lib/db"
import { requireWorkspace } from "@/lib/session"
import { parseQrDefaults } from "@/lib/validation/company"

import { PrintCenter } from "./print-center"

export const metadata: Metadata = { title: "QR & Print center" }

export default async function QrCenterPage() {
  const ws = await requireWorkspace("qr:download")
  const [departments, unassigned, total] = await Promise.all([
    prisma.department.findMany({
      where: { companyId: ws.company.id, archivedAt: null },
      select: {
        id: true,
        name: true,
        code: true,
        _count: { select: { employees: { where: { isActive: true } } } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.employee.count({
      where: { companyId: ws.company.id, isActive: true, departmentId: null },
    }),
    prisma.employee.count({
      where: { companyId: ws.company.id, isActive: true },
    }),
  ])
  return (
    <>
      <PageHeader
        crumbs={[
          { label: ws.company.name, href: "/dashboard" },
          { label: "QR & Print" },
        ]}
        title="QR & Print center"
        description="Bulk-export QR codes as a ZIP or print A4 sheets of ID badges and business cards."
      />
      <div className="p-6">
        <PrintCenter
          departments={departments.map((d) => ({
            id: d.id,
            name: d.name,
            code: d.code,
            active: d._count.employees,
          }))}
          unassigned={unassigned}
          total={total}
          defaults={parseQrDefaults(ws.company.qrDefaults)}
          hasLogo={Boolean(ws.company.logoData)}
          companySlug={ws.company.slug}
        />
      </div>
    </>
  )
}

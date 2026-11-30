import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { readableText, safeHex } from "@/lib/color"
import { prisma } from "@/lib/db"
import { cardBaseUrl } from "@/lib/env"
import {
  employeeInclude,
  type EmployeeWithRelations,
} from "@/lib/services/employees"
import { employeeQrSvg, qrOptionsFromParams } from "@/lib/services/qr-assets"
import { requireWorkspace } from "@/lib/session"

import { PrintToolbar } from "./print-toolbar"

export const metadata: Metadata = { title: "Print badges" }

type SP = Record<string, string | undefined>

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size)
    out.push(items.slice(i, i + size))
  return out
}

export default async function PrintBadgesPage({
  searchParams,
}: {
  searchParams: Promise<SP>
}) {
  const sp = await searchParams
  const ws = await requireWorkspace("qr:download")
  const layout = sp.layout === "card" ? "card" : "badge"
  const params = new URLSearchParams(
    Object.entries(sp).filter(
      (e): e is [string, string] => typeof e[1] === "string"
    )
  )
  const options = { ...qrOptionsFromParams(params, ws.company), size: 512 }

  let employees: EmployeeWithRelations[]
  if (sp.employee) {
    const one = await prisma.employee.findFirst({
      where: { id: sp.employee, companyId: ws.company.id },
      include: employeeInclude,
    })
    if (!one) notFound()
    employees = [one]
  } else {
    employees = await prisma.employee.findMany({
      where: {
        companyId: ws.company.id,
        isActive: true,
        ...(sp.department
          ? { departmentId: sp.department === "none" ? null : sp.department }
          : {}),
      },
      include: employeeInclude,
      orderBy: [{ employeeCode: "asc" }],
      take: 300,
    })
  }

  const accent = safeHex(ws.company.accentColor)
  const onAccent = readableText(accent)
  const perPage = layout === "badge" ? 9 : 10
  const pages = chunk(employees, perPage)
  const backHref = sp.employee
    ? `/dashboard/employees/${sp.employee}`
    : "/dashboard/qr"
  const company = ws.company

  return (
    <div className="min-h-svh bg-subtle print:bg-white">
      <style>{`@page { size: A4; margin: 0; } @media print { html, body { width: 210mm; } }`}</style>
      <PrintToolbar
        count={employees.length}
        layout={layout}
        backHref={backHref}
      />
      {employees.length === 0 ? (
        <p className="py-24 text-center text-sm text-muted-foreground">
          No active employees in this selection.
        </p>
      ) : null}
      <div className="flex flex-col items-center gap-8 py-8 print:gap-0 print:py-0">
        {pages.map((page, pi) => (
          <div
            key={pi}
            className="grid content-start justify-center bg-white text-[#111] ring-1 ring-border print:ring-0"
            style={{
              width: "210mm",
              height: "297mm",
              padding: layout === "badge" ? "10mm 13mm" : "10mm 15mm",
              gridTemplateColumns:
                layout === "badge" ? "repeat(3, 54mm)" : "repeat(2, 85mm)",
              gridAutoRows: layout === "badge" ? "86mm" : "55mm",
              columnGap: layout === "badge" ? "6mm" : "10mm",
              rowGap: layout === "badge" ? "6mm" : "1.5mm",
              breakAfter: pi < pages.length - 1 ? "page" : "auto",
            }}
          >
            {page.map((e) => {
              const svg = employeeQrSvg(
                e,
                company,
                options,
                cardBaseUrl(company)
              )
              const name = `${e.firstName} ${e.lastName}`
              return layout === "badge" ? (
                <div
                  key={e.id}
                  className="flex flex-col overflow-hidden"
                  style={{
                    border: "0.2mm dashed #c8c8c8",
                    borderRadius: "3mm",
                  }}
                >
                  <div
                    className="flex items-center gap-[2mm] px-[3.5mm] py-[2.5mm]"
                    style={{ background: accent, color: onAccent }}
                  >
                    {company.logoData ? (
                      // eslint-disable-next-line @next/next/no-img-element -- data URL logo for print
                      <img
                        src={company.logoData}
                        alt=""
                        className="h-[6mm] w-[6mm] rounded-[1mm] bg-white object-contain p-[0.5mm]"
                      />
                    ) : null}
                    <span className="truncate text-[3mm] font-semibold">
                      {company.name}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col items-center px-[3.5mm] pt-[3mm] text-center">
                    {e.avatarData ? (
                      // eslint-disable-next-line @next/next/no-img-element -- data URL avatar for print
                      <img
                        src={e.avatarData}
                        alt=""
                        className="h-[14mm] w-[14mm] rounded-full object-cover"
                      />
                    ) : null}
                    <p className="mt-[1.5mm] text-[3.6mm] leading-tight font-semibold">
                      {name}
                    </p>
                    <p className="text-[2.6mm] leading-snug text-[#555]">
                      {e.designation}
                    </p>
                    <p className="text-[2.4mm] text-[#777]">
                      {e.department?.name ?? ""}
                    </p>
                    <div
                      className="mt-auto mb-[2mm] h-[26mm] w-[26mm] [&_svg]:h-full [&_svg]:w-full"
                      dangerouslySetInnerHTML={{ __html: svg }}
                    />
                  </div>
                  <div className="flex justify-between border-t border-[#eee] px-[3.5mm] py-[1.5mm] font-mono text-[2.2mm] text-[#777]">
                    <span>{e.employeeCode}</span>
                    <span>
                      {options.mode === "VCARD"
                        ? "Scan to save"
                        : "Scan for card"}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  key={e.id}
                  className="flex overflow-hidden"
                  style={{
                    border: "0.2mm dashed #c8c8c8",
                    borderRadius: "2mm",
                  }}
                >
                  <div
                    className="w-[1.6mm] shrink-0"
                    style={{ background: accent }}
                  />
                  <div className="flex min-w-0 flex-1 flex-col justify-between p-[4.5mm]">
                    <div className="flex items-center gap-[2mm]">
                      {company.logoData ? (
                        // eslint-disable-next-line @next/next/no-img-element -- data URL logo for print
                        <img
                          src={company.logoData}
                          alt=""
                          className="h-[5mm] w-[5mm] object-contain"
                        />
                      ) : null}
                      <span className="truncate text-[2.8mm] font-semibold">
                        {company.name}
                      </span>
                    </div>
                    <div>
                      <p className="text-[3.8mm] leading-tight font-semibold">
                        {name}
                      </p>
                      <p className="text-[2.6mm] text-[#555]">
                        {e.designation}
                      </p>
                      <p className="text-[2.4mm] text-[#777]">
                        {e.department?.name ?? ""}
                      </p>
                    </div>
                    <div className="space-y-[0.4mm] font-mono text-[2.2mm] text-[#555]">
                      <p className="truncate">{e.workEmail}</p>
                      <p className="truncate">
                        {[e.mobileCountryCode, e.mobileNumber]
                          .filter(Boolean)
                          .join(" ")}
                      </p>
                    </div>
                  </div>
                  <div className="flex w-[30mm] shrink-0 flex-col items-center justify-center gap-[1mm] pr-[3mm]">
                    <div
                      className="h-[26mm] w-[26mm] [&_svg]:h-full [&_svg]:w-full"
                      dangerouslySetInnerHTML={{ __html: svg }}
                    />
                    <span className="font-mono text-[2mm] text-[#777]">
                      {e.employeeCode}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

import JSZip from "jszip"

import { assetBaseName, qrPayload, type CardCompany } from "@/lib/cards"
import { prisma, type Db } from "@/lib/db"
import { svgToPng } from "@/lib/qr/png"
import { isHexColor, renderQrSvg } from "@/lib/qr/render"
import { parseQrDefaults, type QrMode } from "@/lib/validation/company"

import { employeeInclude, type EmployeeWithRelations } from "./employees"

export type QrAssetOptions = {
  mode: QrMode
  fgColor: string
  bgColor: string
  showLogo: boolean
  size: number
}

/** Parse QR options from query params, falling back to the company's default template. */
export function qrOptionsFromParams(
  params: URLSearchParams,
  company: { qrDefaults: unknown }
): QrAssetOptions {
  const defaults = parseQrDefaults(company.qrDefaults)
  const mode = params.get("mode")
  const fg = params.get("fg")
  const bg = params.get("bg")
  const logo = params.get("logo")
  const size = Number(params.get("size") ?? 1024)
  return {
    mode: mode === "DYNAMIC" || mode === "VCARD" ? mode : defaults.mode,
    fgColor: fg && isHexColor(fg) ? fg : defaults.fgColor,
    bgColor: bg && isHexColor(bg) ? bg : defaults.bgColor,
    showLogo:
      logo === null ? defaults.showLogo : logo === "1" || logo === "true",
    size: Number.isFinite(size) ? Math.min(4096, Math.max(256, size)) : 1024,
  }
}

export function employeeQrSvg(
  employee: EmployeeWithRelations,
  company: CardCompany & { logoData: string | null },
  options: QrAssetOptions,
  baseUrl: string
): string {
  return renderQrSvg(qrPayload(employee, company, options.mode, baseUrl), {
    fgColor: options.fgColor,
    bgColor: options.bgColor,
    logoDataUrl: options.showLogo ? company.logoData : null,
    size: options.size,
  })
}

export async function employeeQrPng(
  employee: EmployeeWithRelations,
  company: CardCompany & { logoData: string | null },
  options: QrAssetOptions,
  baseUrl: string
): Promise<Buffer> {
  return svgToPng(
    employeeQrSvg(employee, company, options, baseUrl),
    options.size
  )
}

/** Build a ZIP of QR codes for a department (or the whole company), named Department_Code_Name.ext */
export async function buildQrZip(
  companyId: string,
  opts: {
    departmentId?: string | null
    format: "png" | "svg"
    options: QrAssetOptions
    baseUrl: string
    includeInactive?: boolean
  },
  db: Db = prisma
): Promise<{ buffer: Buffer; count: number; filename: string }> {
  const company = await db.company.findUniqueOrThrow({
    where: { id: companyId },
  })
  const employees = await db.employee.findMany({
    where: {
      companyId,
      ...(opts.includeInactive ? {} : { isActive: true }),
      ...(opts.departmentId
        ? {
            departmentId:
              opts.departmentId === "none" ? null : opts.departmentId,
          }
        : {}),
    },
    include: employeeInclude,
    orderBy: [{ employeeCode: "asc" }],
  })
  const zip = new JSZip()
  const used = new Set<string>()
  for (const employee of employees) {
    let name = assetBaseName(employee)
    while (used.has(name)) name = `${name}-1`
    used.add(name)
    if (opts.format === "svg") {
      zip.file(
        `${name}.svg`,
        employeeQrSvg(employee, company, opts.options, opts.baseUrl)
      )
    } else {
      zip.file(
        `${name}.png`,
        await employeeQrPng(employee, company, opts.options, opts.baseUrl)
      )
    }
  }
  const buffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
  })
  const scope = opts.departmentId
    ? (opts.departmentId === "none"
        ? "Unassigned"
        : (employees[0]?.department?.name ?? "Department")
      ).replace(/[^A-Za-z0-9-]+/g, "-")
    : "All"
  return {
    buffer,
    count: employees.length,
    filename: `${company.slug}_${scope}_qr-${opts.options.mode.toLowerCase()}_${opts.format}.zip`,
  }
}

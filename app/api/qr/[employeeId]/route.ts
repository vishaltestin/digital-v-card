import { assetBaseName } from "@/lib/cards"
import { cardBaseUrl } from "@/lib/env"
import { attachment, errorResponse } from "@/lib/http"
import { getEmployee } from "@/lib/services/employees"
import {
  employeeQrPng,
  employeeQrSvg,
  qrOptionsFromParams,
} from "@/lib/services/qr-assets"
import { getActor } from "@/lib/session"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ employeeId: string }> }
) {
  try {
    const { employeeId } = await params
    const actor = await getActor("qr:download")
    const employee = await getEmployee(actor.companyId, employeeId)
    if (!employee)
      return Response.json({ error: "Employee not found" }, { status: 404 })
    const url = new URL(request.url)
    const company = actor.workspace.company
    const options = qrOptionsFromParams(url.searchParams, company)
    const format = url.searchParams.get("format") === "svg" ? "svg" : "png"
    const download = url.searchParams.get("download") !== "0"
    const base = `${assetBaseName(employee)}_${options.mode === "VCARD" ? "vcard" : "card"}`
    const headers: Record<string, string> = {
      "Cache-Control": "private, no-store",
    }
    if (download)
      headers["Content-Disposition"] = attachment(`${base}.${format}`)

    if (format === "svg") {
      const svg = employeeQrSvg(
        employee,
        company,
        options,
        cardBaseUrl(company)
      )
      return new Response(svg, {
        headers: { ...headers, "Content-Type": "image/svg+xml; charset=utf-8" },
      })
    }
    const png = await employeeQrPng(
      employee,
      company,
      options,
      cardBaseUrl(company)
    )
    return new Response(new Uint8Array(png), {
      headers: { ...headers, "Content-Type": "image/png" },
    })
  } catch (error) {
    return errorResponse(error)
  }
}

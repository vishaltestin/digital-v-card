import { downloadableVCard } from "@/lib/cards"
import { attachment, errorResponse } from "@/lib/http"
import { getEmployee } from "@/lib/services/employees"
import { getActor } from "@/lib/session"
import { vcardFilename } from "@/lib/vcard"

/** Authenticated `.vcf` download for the dashboard (works for inactive employees too). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const actor = await getActor("qr:download")
    const employee = await getEmployee(actor.companyId, id)
    if (!employee)
      return Response.json({ error: "Employee not found" }, { status: 404 })
    return new Response(downloadableVCard(employee, actor.workspace.company), {
      headers: {
        "Content-Type": "text/vcard; charset=utf-8",
        "Content-Disposition": attachment(
          vcardFilename(employee.firstName, employee.lastName)
        ),
        "Cache-Control": "private, no-store",
      },
    })
  } catch (error) {
    return errorResponse(error)
  }
}

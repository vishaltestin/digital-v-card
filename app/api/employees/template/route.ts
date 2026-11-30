import { attachment, errorResponse } from "@/lib/http"
import { csvTemplate } from "@/lib/services/employees"
import { getActor } from "@/lib/session"

export async function GET() {
  try {
    await getActor("employee:import")
    return new Response(csvTemplate(), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": attachment(
          "digital-fueled-employee-import-template.csv"
        ),
        "Cache-Control": "private, no-store",
      },
    })
  } catch (error) {
    return errorResponse(error)
  }
}

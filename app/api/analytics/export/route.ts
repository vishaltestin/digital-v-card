import { attachment, errorResponse } from "@/lib/http"
import {
  advancedAnalytics,
  analyticsToCsv,
  parseRange,
} from "@/lib/services/analytics"
import { getActor } from "@/lib/session"

export async function GET(request: Request) {
  try {
    const actor = await getActor("employee:export")
    const url = new URL(request.url)
    const days = parseRange(url.searchParams.get("range") ?? undefined)
    const department = url.searchParams.get("department")
    const data = await advancedAnalytics(actor.companyId, {
      days,
      departmentId: department && department !== "all" ? department : null,
    })
    const date = new Date().toISOString().slice(0, 10)
    return new Response(analyticsToCsv(data), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": attachment(
          `${actor.workspace.company.slug}-card-analytics-${days}d-${date}.csv`
        ),
        "Cache-Control": "private, no-store",
      },
    })
  } catch (error) {
    return errorResponse(error)
  }
}

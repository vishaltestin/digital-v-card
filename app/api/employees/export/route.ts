import { writeAudit } from "@/lib/audit"
import { attachment, errorResponse } from "@/lib/http"
import { employeesToCsv, listEmployees } from "@/lib/services/employees"
import { getActor } from "@/lib/session"

export async function GET(request: Request) {
  try {
    const actor = await getActor("employee:export")
    const url = new URL(request.url)
    const status = url.searchParams.get("status")
    const employees = await listEmployees(actor.companyId, {
      q: url.searchParams.get("q") ?? undefined,
      departmentId: url.searchParams.get("department") ?? undefined,
      status: status === "active" || status === "inactive" ? status : "all",
    })
    await writeAudit({
      companyId: actor.companyId,
      actorId: actor.userId,
      action: "employee.exported",
      entityType: "Employee",
      metadata: { count: employees.length },
      ip: actor.ip,
    })
    const date = new Date().toISOString().slice(0, 10)
    return new Response(employeesToCsv(employees), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": attachment(
          `${actor.workspace.company.slug}-employees-${date}.csv`
        ),
        "Cache-Control": "private, no-store",
      },
    })
  } catch (error) {
    return errorResponse(error)
  }
}

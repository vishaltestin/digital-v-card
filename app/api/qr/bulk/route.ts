import { cardBaseUrl } from "@/lib/env"
import { attachment, errorResponse } from "@/lib/http"
import { rateLimit } from "@/lib/rate-limit"
import { buildQrZip, qrOptionsFromParams } from "@/lib/services/qr-assets"
import { getActor } from "@/lib/session"

export const maxDuration = 60

export async function GET(request: Request) {
  try {
    const actor = await getActor("qr:download")
    const limit = await rateLimit(`zip:${actor.userId}`, 20, 600)
    if (!limit.ok) {
      return Response.json(
        { error: "Too many bulk exports. Try again shortly." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        }
      )
    }
    const url = new URL(request.url)
    const format = url.searchParams.get("format") === "svg" ? "svg" : "png"
    const departmentId = url.searchParams.get("department") || null
    const options = qrOptionsFromParams(
      url.searchParams,
      actor.workspace.company
    )
    const zip = await buildQrZip(actor.companyId, {
      departmentId,
      format,
      options,
      baseUrl: cardBaseUrl(actor.workspace.company),
      includeInactive: url.searchParams.get("inactive") === "1",
    })
    if (zip.count === 0) {
      return Response.json(
        { error: "No active employees in this selection" },
        { status: 404 }
      )
    }
    return new Response(new Uint8Array(zip.buffer), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": attachment(zip.filename),
        "Cache-Control": "private, no-store",
        "X-Item-Count": String(zip.count),
      },
    })
  } catch (error) {
    return errorResponse(error)
  }
}

import { ForbiddenError } from "@/lib/rbac"

export function errorResponse(error: unknown): Response {
  if (error instanceof ForbiddenError) {
    return Response.json({ error: error.message }, { status: 403 })
  }
  console.error(error)
  return Response.json({ error: "Internal error" }, { status: 500 })
}

export function attachment(filename: string) {
  const ascii = filename.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "")
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`
}

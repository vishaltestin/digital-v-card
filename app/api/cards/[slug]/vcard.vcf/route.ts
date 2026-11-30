import { vcardResponse } from "@/lib/services/cards"

/** Public one-tap "Save Contact" endpoint for Dynamic Card QR codes. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  return vcardResponse(request, slug)
}

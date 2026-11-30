import type { ScanChannel, ScanKind } from "@/generated/prisma/client"
import { downloadableVCard } from "@/lib/cards"
import { prisma, type Db } from "@/lib/db"
import { detectDevice, isBot } from "@/lib/device"
import { clientIp, rateLimit } from "@/lib/rate-limit"
import { vcardFilename } from "@/lib/vcard"

import { employeeInclude } from "./employees"

/** `?src=` → scan channel. QR codes append `qr`, NFC tags append `nfc`. */
export function channelFromSrc(src: string | null | undefined): ScanChannel {
  if (src === "qr") return "QR"
  if (src === "nfc") return "NFC"
  return "LINK"
}

/**
 * When a card is requested on a custom domain, it must belong to the company
 * that verified that domain. App hosts and unknown hosts are allowed.
 */
export async function cardAllowedOnHost(
  card: { companyId: string },
  host: string | null,
  appHostname: string,
  db: Db = prisma
): Promise<boolean> {
  const h = (host ?? "").toLowerCase().split(":")[0]
  if (!h || h === appHostname.split(":")[0]) return true
  const owner = await db.company.findUnique({
    where: { customDomain: h },
    select: { id: true, customDomainVerifiedAt: true },
  })
  if (!owner || !owner.customDomainVerifiedAt) return true
  return owner.id === card.companyId
}

export async function findCardBySlug(slug: string, db: Db = prisma) {
  if (!/^[a-z0-9-]{3,120}$/.test(slug)) return null
  return db.employee.findUnique({
    where: { cardSlug: slug },
    include: {
      ...employeeInclude,
      company: {
        select: {
          id: true,
          name: true,
          slug: true,
          website: true,
          logoData: true,
          accentColor: true,
          supportEmail: true,
          supportPhone: true,
          cardFields: true,
          cardTemplate: true,
          customDomain: true,
          customDomainVerifiedAt: true,
        },
      },
    },
  })
}

export type PublicCard = NonNullable<Awaited<ReturnType<typeof findCardBySlug>>>

export type CardLookup =
  | { status: "active"; card: PublicCard }
  | { status: "inactive"; card: PublicCard }
  | { status: "missing" }

export async function lookupCard(
  slug: string,
  db: Db = prisma
): Promise<CardLookup> {
  const card = await findCardBySlug(slug, db)
  if (!card) return { status: "missing" }
  if (!card.isActive) return { status: "inactive", card }
  return { status: "active", card }
}

export async function recordScan(
  card: { id: string; companyId: string },
  kind: ScanKind,
  channel: ScanChannel,
  userAgent: string | null,
  db: Db = prisma
) {
  if (isBot(userAgent)) return false
  await db.scanEvent.create({
    data: {
      companyId: card.companyId,
      employeeId: card.id,
      kind,
      channel,
      device: detectDevice(userAgent),
    },
  })
  return true
}

/**
 * `GET /api/cards/[slug]/vcard.vcf` implementation. Kept framework-agnostic
 * (standard Request/Response) so integration tests can call it directly.
 */
export async function vcardResponse(
  request: Request,
  slug: string,
  db: Db = prisma
): Promise<Response> {
  const ip = clientIp(request.headers)
  const limit = await rateLimit(`vcf:${ip}`, 120, 60, db)
  if (!limit.ok) {
    return new Response("Too many requests", {
      status: 429,
      headers: {
        "Retry-After": String(limit.retryAfterSeconds),
        "Cache-Control": "no-store",
      },
    })
  }
  const lookup = await lookupCard(slug, db)
  if (lookup.status === "missing") {
    return new Response("Card not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    })
  }
  if (lookup.status === "inactive") {
    return new Response("This contact card has been deactivated", {
      status: 410,
      headers: { "Cache-Control": "no-store" },
    })
  }
  const { card } = lookup
  const body = downloadableVCard(card, card.company)
  const url = new URL(request.url)
  const channel = channelFromSrc(url.searchParams.get("src"))
  await recordScan(card, "SAVE", channel, request.headers.get("user-agent"), db)
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${vcardFilename(card.firstName, card.lastName)}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}

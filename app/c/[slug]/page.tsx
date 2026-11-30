import type { Metadata, Viewport } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { after } from "next/server"
import { UserXIcon } from "lucide-react"

import { CardView, cardPageBackground } from "@/components/card/card-view"
import { isCardTemplate } from "@/lib/card-templates"
import { buildCardView } from "@/lib/card-view"
import { appHost, cardBaseUrl } from "@/lib/env"
import {
  cardAllowedOnHost,
  channelFromSrc,
  lookupCard,
  recordScan,
} from "@/lib/services/cards"
import { parseCardFields } from "@/lib/validation/company"

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ src?: string; design?: string }>
}

export const dynamic = "force-dynamic"

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const lookup = await lookupCard(slug)
  if (lookup.status !== "active") {
    return {
      title: "Card unavailable",
      robots: { index: false, follow: false },
    }
  }
  const { card } = lookup
  return {
    title: `${card.firstName} ${card.lastName} · ${card.company.name}`,
    description: `${card.designation}${card.department ? `, ${card.department.name}` : ""} at ${card.company.name}`,
    robots: { index: false, follow: false },
  }
}

export default async function PublicCardPage({ params, searchParams }: Props) {
  const [{ slug }, { src, design }] = await Promise.all([params, searchParams])
  const lookup = await lookupCard(slug)
  if (lookup.status === "missing") notFound()
  const requestHeaders = await headers()
  if (
    !(await cardAllowedOnHost(
      lookup.card,
      requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host"),
      appHost()
    ))
  )
    notFound()

  if (lookup.status === "inactive") {
    const { card } = lookup
    return (
      <main className="flex min-h-svh items-center justify-center bg-subtle px-6">
        <div className="w-full max-w-sm rounded-lg border bg-background p-8 text-center">
          <UserXIcon className="mx-auto size-6 text-muted-foreground" />
          <h1 className="mt-4 text-lg font-semibold">
            This card is no longer active
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The contact card you scanned has been deactivated by{" "}
            {card.company.name}.
            {card.company.supportEmail
              ? " For help, contact the company directly."
              : ""}
          </p>
          {card.company.supportEmail ? (
            <a
              href={`mailto:${card.company.supportEmail}`}
              className="mt-4 inline-block font-mono text-sm underline underline-offset-4"
            >
              {card.company.supportEmail}
            </a>
          ) : null}
          <p className="mt-6 font-mono text-[11px] text-muted-foreground uppercase">
            Status 410 · Gone
          </p>
        </div>
      </main>
    )
  }

  const { card } = lookup
  const channel = channelFromSrc(src)
  // `?design=<id>` previews another design from the dashboard; it is not counted.
  const previewDesign = isCardTemplate(design) ? design : undefined
  const ua = requestHeaders.get("user-agent")
  if (!previewDesign) {
    after(async () => {
      await recordScan(card, "VIEW", channel, ua)
    })
  }

  const view = buildCardView(card, parseCardFields(card.company.cardFields), {
    shareUrl: `${cardBaseUrl(card.company)}/c/${card.cardSlug}`,
    channel: channel === "LINK" ? null : channel === "QR" ? "qr" : "nfc",
    template: previewDesign,
  })

  return (
    <main
      className="min-h-svh sm:py-10"
      style={{ background: cardPageBackground(view) }}
    >
      <CardView
        view={view}
        className="mx-auto min-h-svh max-w-md sm:min-h-0 sm:rounded-lg sm:border sm:border-black/5"
      />
    </main>
  )
}

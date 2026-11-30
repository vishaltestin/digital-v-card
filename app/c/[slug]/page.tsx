import type { Metadata, Viewport } from "next"
import { headers } from "next/headers"
import Link from "next/link"
import { notFound } from "next/navigation"
import { after } from "next/server"
import {
  BuildingIcon,
  GlobeIcon,
  LinkIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  PhoneIcon,
  SmartphoneIcon,
  UserRoundPlusIcon,
  UserXIcon,
} from "lucide-react"

import { BrandMark } from "@/components/brand"
import { readableText, safeHex } from "@/lib/color"
import { lookupCard, recordScan } from "@/lib/services/cards"
import { parseCardFields } from "@/lib/validation/company"
import { composePhone } from "@/lib/vcard"

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ src?: string }>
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

function initials(first: string, last: string) {
  return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase()
}

function prettyUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")
}

export default async function PublicCardPage({ params, searchParams }: Props) {
  const [{ slug }, { src }] = await Promise.all([params, searchParams])
  const lookup = await lookupCard(slug)
  if (lookup.status === "missing") notFound()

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
  const channel = src === "qr" ? "QR" : "LINK"
  const ua = (await headers()).get("user-agent")
  after(async () => {
    await recordScan(card, "VIEW", channel, ua)
  })

  const fields = parseCardFields(card.company.cardFields)
  const accent = safeHex(card.company.accentColor)
  const onAccent = readableText(accent)
  const name = `${card.firstName} ${card.lastName}`
  const mobile = composePhone(card.mobileCountryCode, card.mobileNumber)
  const work = fields.workPhone
    ? composePhone(card.workCountryCode, card.workNumber)
    : null
  const website = fields.website ? (card.website ?? card.company.website) : null
  const linkedin = fields.linkedin ? card.linkedinUrl : null
  const loc = fields.address ? card.officeLocation : null
  const address = loc
    ? [loc.line1, loc.line2, loc.city, loc.region, loc.postalCode, loc.country]
        .filter(Boolean)
        .join(", ")
    : null
  const whatsapp = mobile
    ? `https://wa.me/${mobile.replace(/[^\d]/g, "")}`
    : null
  const vcfHref = `/api/cards/${card.cardSlug}/vcard.vcf${channel === "QR" ? "?src=qr" : ""}`

  const rows: Array<{
    icon: React.ReactNode
    label: string
    value: string
    href?: string
    mono?: boolean
  }> = []
  if (mobile)
    rows.push({
      icon: <SmartphoneIcon />,
      label: "Mobile",
      value: mobile,
      href: `tel:${mobile}`,
      mono: true,
    })
  if (work)
    rows.push({
      icon: <PhoneIcon />,
      label: "Work",
      value: work,
      href: `tel:${work}`,
      mono: true,
    })
  rows.push({
    icon: <MailIcon />,
    label: "Email",
    value: card.workEmail,
    href: `mailto:${card.workEmail}`,
  })
  if (fields.personalEmail && card.personalEmail)
    rows.push({
      icon: <MailIcon />,
      label: "Personal",
      value: card.personalEmail,
      href: `mailto:${card.personalEmail}`,
    })
  if (website)
    rows.push({
      icon: <GlobeIcon />,
      label: "Website",
      value: prettyUrl(website),
      href: website,
    })
  if (linkedin)
    rows.push({
      icon: <LinkIcon />,
      label: "LinkedIn",
      value: prettyUrl(linkedin),
      href: linkedin,
    })
  if (address)
    rows.push({
      icon: <MapPinIcon />,
      label: card.officeLocation?.city ?? "Office",
      value: address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    })

  type CardAction = {
    label: string
    href: string
    icon: React.ReactNode
    external?: boolean
  }
  const actions: CardAction[] = []
  if (mobile)
    actions.push({ label: "Call", href: `tel:${mobile}`, icon: <PhoneIcon /> })
  actions.push({
    label: "Email",
    href: `mailto:${card.workEmail}`,
    icon: <MailIcon />,
  })
  if (whatsapp)
    actions.push({
      label: "WhatsApp",
      href: whatsapp,
      icon: <MessageCircleIcon />,
      external: true,
    })

  return (
    <main className="min-h-svh bg-subtle sm:py-10">
      <article className="mx-auto min-h-svh max-w-md bg-background sm:min-h-0 sm:overflow-hidden sm:rounded-lg sm:border">
        <header className="h-24" style={{ background: accent }}>
          <div
            className="flex items-center gap-2 px-5 pt-4"
            style={{ color: onAccent }}
          >
            {card.company.logoData ? (
              // eslint-disable-next-line @next/next/no-img-element -- inline data URL logo
              <img
                src={card.company.logoData}
                alt=""
                className="size-6 rounded bg-white object-contain p-0.5"
              />
            ) : (
              <BuildingIcon className="size-4" />
            )}
            <span className="text-sm font-medium">{card.company.name}</span>
          </div>
        </header>
        <div className="-mt-10 px-5">
          {card.avatarData && fields.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- inline data URL avatar
            <img
              src={card.avatarData}
              alt={name}
              className="size-20 rounded-full border-4 border-background bg-muted object-cover"
            />
          ) : (
            <div className="flex size-20 items-center justify-center rounded-full border-4 border-background bg-muted text-xl font-semibold text-muted-foreground">
              {initials(card.firstName, card.lastName)}
            </div>
          )}
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">{name}</h1>
          <p className="text-sm text-foreground/80">{card.designation}</p>
          <p className="text-sm text-muted-foreground">
            {[card.department?.name, card.company.name]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {fields.bio && card.bio ? (
            <p className="mt-4 text-sm leading-relaxed text-foreground/80">
              {card.bio}
            </p>
          ) : null}

          <a
            href={vcfHref}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-md text-sm font-medium transition-opacity hover:opacity-90"
            style={{ background: accent, color: onAccent }}
          >
            <UserRoundPlusIcon className="size-4" />
            Save contact
          </a>
          <div
            className="mt-2 grid gap-2"
            style={{
              gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))`,
            }}
          >
            {actions.map((a) => (
              <a
                key={a.label}
                href={a.href}
                {...(a.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="flex h-11 items-center justify-center gap-2 rounded-md border text-sm font-medium hover:bg-muted [&_svg]:size-4"
              >
                {a.icon}
                {a.label}
              </a>
            ))}
          </div>
        </div>

        <ul className="mt-6 divide-y border-t">
          {rows.map((r) => (
            <li key={`${r.label}-${r.value}`}>
              <a
                href={r.href}
                {...(r.href?.startsWith("http")
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="flex items-start gap-3 px-5 py-3 hover:bg-muted/60 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground"
              >
                {r.icon}
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-muted-foreground">
                    {r.label}
                  </span>
                  <span
                    className={`block text-sm break-words ${r.mono ? "font-mono tabular-nums" : ""}`}
                  >
                    {r.value}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <footer className="border-t px-5 py-4 text-xs text-muted-foreground">
          {card.company.supportEmail || card.company.supportPhone ? (
            <p>
              {card.company.name} support:{" "}
              {card.company.supportEmail ? (
                <a
                  href={`mailto:${card.company.supportEmail}`}
                  className="underline underline-offset-2"
                >
                  {card.company.supportEmail}
                </a>
              ) : null}
              {card.company.supportEmail && card.company.supportPhone
                ? " · "
                : null}
              {card.company.supportPhone ? (
                <a
                  href={`tel:${card.company.supportPhone.replace(/[^\d+]/g, "")}`}
                  className="font-mono underline underline-offset-2"
                >
                  {card.company.supportPhone}
                </a>
              ) : null}
            </p>
          ) : null}
          <Link
            href="/"
            className="mt-3 flex items-center gap-1.5 hover:text-foreground"
          >
            <BrandMark className="size-3.5" />
            Digital card by Digital Fueled
          </Link>
        </footer>
      </article>
    </main>
  )
}

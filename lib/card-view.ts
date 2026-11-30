import { accentOnDark, mixHex, readableText, safeHex } from "@/lib/color"
import type { SocialKind } from "@/components/card/social-icon"
import {
  CARD_TEMPLATES,
  resolveCardTemplate,
  type CardTemplateId,
} from "@/lib/card-templates"
import type { CardFields } from "@/lib/validation/company"
import { composePhone } from "@/lib/vcard"

/**
 * Serializable view model for a digital card. Built once on the server and
 * rendered by any template, including the scaled previews in settings.
 */
export type CardView = {
  template: CardTemplateId
  name: string
  initials: string
  designation: string
  department: string | null
  companyName: string
  companyLogo: string | null
  avatar: string | null
  bio: string | null
  accent: string
  onAccent: string
  /** Accent tint for text/borders on the template's surface. */
  accentInk: string
  /** Very light accent wash for soft backgrounds. */
  accentSoft: string
  vcfHref: string
  shareUrl: string
  actions: Array<{
    kind: "call" | "email" | "whatsapp"
    label: string
    href: string
    external?: boolean
  }>
  socials: Array<{ kind: SocialKind; label: string; url: string }>
  rows: Array<{
    kind: "mobile" | "work" | "email" | "personal" | "website" | "address"
    label: string
    value: string
    href: string
    mono?: boolean
  }>
  map: { query: string; name: string; place: string; address: string } | null
  support: { email: string | null; phone: string | null } | null
}

export type CardSource = {
  firstName: string
  lastName: string
  designation: string
  workEmail: string
  personalEmail: string | null
  mobileCountryCode: string | null
  mobileNumber: string | null
  workCountryCode: string | null
  workNumber: string | null
  website: string | null
  linkedinUrl: string | null
  xUrl: string | null
  instagramUrl: string | null
  facebookUrl: string | null
  youtubeUrl: string | null
  avatarData: string | null
  bio: string | null
  cardSlug: string
  cardTemplate?: string | null
  department: { name: string } | null
  officeLocation: {
    name: string
    line1: string
    line2: string | null
    city: string
    region: string | null
    postalCode: string | null
    country: string
  } | null
  company: {
    name: string
    website: string | null
    logoData: string | null
    accentColor: string | null
    supportEmail: string | null
    supportPhone: string | null
    cardTemplate?: string | null
  }
}

function prettyUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")
}

export function buildCardView(
  card: CardSource,
  fields: CardFields,
  opts: {
    shareUrl: string
    /** `src` tracking suffix for the .vcf link (qr | nfc), if any. */
    channel?: "qr" | "nfc" | null
    /** Force a design (previews); otherwise employee → company → classic. */
    template?: CardTemplateId
  }
): CardView {
  const template =
    opts.template ??
    resolveCardTemplate(card.cardTemplate, card.company.cardTemplate)
  const meta = CARD_TEMPLATES[template]
  const accent = safeHex(card.company.accentColor)
  const dark = meta.palette === CARD_TEMPLATES.midnight.palette
  const name = `${card.firstName} ${card.lastName}`
  const mobile = composePhone(card.mobileCountryCode, card.mobileNumber)
  const work = fields.workPhone
    ? composePhone(card.workCountryCode, card.workNumber)
    : null
  const website = fields.website ? (card.website ?? card.company.website) : null

  const socials: CardView["socials"] = []
  if (fields.linkedin && card.linkedinUrl)
    socials.push({ kind: "linkedin", label: "LinkedIn", url: card.linkedinUrl })
  if (fields.social) {
    if (card.xUrl) socials.push({ kind: "x", label: "X", url: card.xUrl })
    if (card.instagramUrl)
      socials.push({
        kind: "instagram",
        label: "Instagram",
        url: card.instagramUrl,
      })
    if (card.facebookUrl)
      socials.push({
        kind: "facebook",
        label: "Facebook",
        url: card.facebookUrl,
      })
    if (card.youtubeUrl)
      socials.push({ kind: "youtube", label: "YouTube", url: card.youtubeUrl })
  }

  const loc = fields.address ? card.officeLocation : null
  const address = loc
    ? [loc.line1, loc.line2, loc.city, loc.region, loc.postalCode, loc.country]
        .filter(Boolean)
        .join(", ")
    : null

  const rows: CardView["rows"] = []
  if (mobile)
    rows.push({
      kind: "mobile",
      label: "Mobile",
      value: mobile,
      href: `tel:${mobile}`,
      mono: true,
    })
  if (work)
    rows.push({
      kind: "work",
      label: "Work",
      value: work,
      href: `tel:${work}`,
      mono: true,
    })
  rows.push({
    kind: "email",
    label: "Email",
    value: card.workEmail,
    href: `mailto:${card.workEmail}`,
  })
  if (fields.personalEmail && card.personalEmail)
    rows.push({
      kind: "personal",
      label: "Personal",
      value: card.personalEmail,
      href: `mailto:${card.personalEmail}`,
    })
  if (website)
    rows.push({
      kind: "website",
      label: "Website",
      value: prettyUrl(website),
      href: website,
    })
  if (address)
    rows.push({
      kind: "address",
      label: loc?.city ?? "Office",
      value: address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    })

  const actions: CardView["actions"] = []
  if (mobile)
    actions.push({ kind: "call", label: "Call", href: `tel:${mobile}` })
  actions.push({
    kind: "email",
    label: "Email",
    href: `mailto:${card.workEmail}`,
  })
  if (mobile)
    actions.push({
      kind: "whatsapp",
      label: "WhatsApp",
      href: `https://wa.me/${mobile.replace(/[^\d]/g, "")}`,
      external: true,
    })

  const support =
    card.company.supportEmail || card.company.supportPhone
      ? {
          email: card.company.supportEmail,
          phone: card.company.supportPhone,
        }
      : null

  return {
    template,
    name,
    initials:
      `${card.firstName[0] ?? ""}${card.lastName[0] ?? ""}`.toUpperCase(),
    designation: card.designation,
    department: card.department?.name ?? null,
    companyName: card.company.name,
    companyLogo: card.company.logoData,
    avatar: fields.photo ? card.avatarData : null,
    bio: fields.bio ? card.bio : null,
    accent,
    onAccent: readableText(accent),
    accentInk: dark ? accentOnDark(accent) : accent,
    accentSoft: dark
      ? mixHex(accent, meta.palette.card, 0.82)
      : mixHex(accent, "#FFFFFF", 0.9),
    vcfHref: `/api/cards/${card.cardSlug}/vcard.vcf${opts.channel ? `?src=${opts.channel}` : ""}`,
    shareUrl: opts.shareUrl,
    actions,
    socials,
    rows,
    map:
      fields.map && address
        ? {
            query: encodeURIComponent(address),
            name: loc?.name ?? "Office",
            place: [loc?.city, loc?.country].filter(Boolean).join(", "),
            address,
          }
        : null,
    support,
  }
}

/** Fictional person used for design previews in settings. */
export const SAMPLE_CARD: CardSource = {
  firstName: "Alex",
  lastName: "Morgan",
  designation: "Head of Partnerships",
  workEmail: "alex.morgan@example.com",
  personalEmail: null,
  mobileCountryCode: "+91",
  mobileNumber: "98100 12345",
  workCountryCode: "+91",
  workNumber: "11 4050 6000",
  website: null,
  linkedinUrl: "https://www.linkedin.com/in/alexmorgan",
  xUrl: "https://x.com/alexmorgan",
  instagramUrl: "https://instagram.com/alexmorgan",
  facebookUrl: null,
  youtubeUrl: null,
  avatarData: null,
  bio: "Builds long-term partnerships with brands across India.",
  cardSlug: "alex-morgan-sample00",
  department: { name: "Partnerships" },
  officeLocation: {
    name: "Delhi HQ",
    line1: "148 Barakhamba Road",
    line2: null,
    city: "New Delhi",
    region: "Delhi",
    postalCode: "110001",
    country: "India",
  },
  company: {
    name: "Your Company",
    website: "https://example.com",
    logoData: null,
    accentColor: "#00339C",
    supportEmail: null,
    supportPhone: null,
  },
}

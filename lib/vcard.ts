/**
 * RFC 2426 vCard 3.0 builder.
 *
 * - CRLF (`\r\n`) line endings, including after END:VCARD.
 * - TEXT values escape backslash, comma, semicolon and newlines.
 * - Lines are folded at 75 octets (UTF-8 safe) with CRLF + single space.
 * - Structured values (N, ORG, ADR) escape each component individually.
 *
 * The same builder produces the offline QR payload (no PHOTO / NOTE, so the
 * matrix stays small) and the downloadable `.vcf` (photo embedded).
 */

export const CRLF = "\r\n"
export const MAX_LINE_OCTETS = 75

export type VCardAddress = {
  street?: string | null
  extended?: string | null
  city?: string | null
  region?: string | null
  postalCode?: string | null
  country?: string | null
}

export type VCardPhoto = { base64: string; type: "JPEG" | "PNG" }

export type VCardContact = {
  firstName: string
  lastName: string
  organization?: string | null
  department?: string | null
  title?: string | null
  mobilePhone?: string | null
  workPhone?: string | null
  workEmail?: string | null
  personalEmail?: string | null
  website?: string | null
  linkedinUrl?: string | null
  /** Social profile URLs keyed by network (x, instagram, facebook, youtube). */
  social?: Partial<Record<SocialNetwork, string | null>> | null
  address?: VCardAddress | null
  note?: string | null
  photo?: VCardPhoto | null
}

export type SocialNetwork = "x" | "instagram" | "facebook" | "youtube"

const SOCIAL_TYPES: Record<SocialNetwork, string> = {
  x: "twitter",
  instagram: "instagram",
  facebook: "facebook",
  youtube: "youtube",
}

export type VCardOptions = {
  /** Include X-SOCIALPROFILE lines (downloadable .vcf only, keeps QR small). */
  includeSocial?: boolean
  /** Include PHOTO (base64). Never used for QR payloads. */
  includePhoto?: boolean
  /** Include NOTE (bio). */
  includeNote?: boolean
}

const encoder = new TextEncoder()

export function octets(value: string): number {
  return encoder.encode(value).length
}

/** Escape a vCard 3.0 TEXT value (RFC 2426 §4). */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
}

/** Strip characters that must never appear unescaped in a URI/TEL/EMAIL value. */
function cleanRaw(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim()
}

/** E.164-ish normalisation: keeps a leading + and digits only. */
export function normalizePhone(value: string): string {
  const trimmed = value.trim()
  const digits = trimmed.replace(/[^\d]/g, "")
  if (!digits) return ""
  return trimmed.startsWith("+") ? `+${digits}` : digits
}

/** Join an optional country code ("+91") with a national number. */
export function composePhone(
  countryCode: string | null | undefined,
  number: string | null | undefined
): string | null {
  if (!number || !number.trim()) return null
  const national = number.replace(/[^\d]/g, "")
  if (!national) return null
  const trimmed = number.trim()
  if (trimmed.startsWith("+")) return normalizePhone(trimmed)
  const cc = (countryCode ?? "").replace(/[^\d]/g, "")
  return cc ? `+${cc}${national.replace(/^0+/, "")}` : national
}

/** Fold a content line to ≤75 octets per physical line, never splitting a UTF-8 sequence. */
export function foldLine(line: string): string {
  if (octets(line) <= MAX_LINE_OCTETS) return line
  const parts: string[] = []
  let current = ""
  let currentOctets = 0
  let limit = MAX_LINE_OCTETS
  for (const char of line) {
    const size = octets(char)
    if (currentOctets + size > limit) {
      parts.push(current)
      current = ""
      currentOctets = 0
      limit = MAX_LINE_OCTETS - 1 // continuation lines start with one space
    }
    current += char
    currentOctets += size
  }
  if (current) parts.push(current)
  return parts.join(`${CRLF} `)
}

/** Reverse of foldLine — used by tests and the parser. */
export function unfold(text: string): string {
  return text.replace(/\r\n[ \t]/g, "")
}

function has(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0
}

export function fullName(
  contact: Pick<VCardContact, "firstName" | "lastName">
) {
  return [contact.firstName, contact.lastName]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(" ")
}

export function buildVCard(
  contact: VCardContact,
  options: VCardOptions = {}
): string {
  const lines: string[] = ["BEGIN:VCARD", "VERSION:3.0"]
  const first = contact.firstName.trim()
  const last = contact.lastName.trim()

  lines.push(`N:${escapeText(last)};${escapeText(first)};;;`)
  lines.push(`FN:${escapeText(fullName(contact) || first || last)}`)

  if (has(contact.organization)) {
    const org = [escapeText(contact.organization.trim())]
    if (has(contact.department)) org.push(escapeText(contact.department.trim()))
    lines.push(`ORG:${org.join(";")}`)
  }
  if (has(contact.title))
    lines.push(`TITLE:${escapeText(contact.title.trim())}`)

  if (has(contact.mobilePhone)) {
    const tel = normalizePhone(contact.mobilePhone)
    if (tel) lines.push(`TEL;TYPE=CELL,VOICE:${tel}`)
  }
  if (has(contact.workPhone)) {
    const tel = normalizePhone(contact.workPhone)
    if (tel) lines.push(`TEL;TYPE=WORK,VOICE:${tel}`)
  }
  if (has(contact.workEmail))
    lines.push(`EMAIL;TYPE=WORK,INTERNET:${cleanRaw(contact.workEmail)}`)
  if (has(contact.personalEmail))
    lines.push(`EMAIL;TYPE=HOME,INTERNET:${cleanRaw(contact.personalEmail)}`)
  if (has(contact.website)) lines.push(`URL:${cleanRaw(contact.website)}`)
  if (has(contact.linkedinUrl)) {
    const linkedin = cleanRaw(contact.linkedinUrl)
    lines.push(`URL;TYPE=LinkedIn:${linkedin}`)
  }
  if (options.includeSocial && contact.social) {
    for (const key of Object.keys(SOCIAL_TYPES) as SocialNetwork[]) {
      const url = contact.social[key]
      if (has(url))
        lines.push(`X-SOCIALPROFILE;TYPE=${SOCIAL_TYPES[key]}:${cleanRaw(url)}`)
    }
  }

  const adr = contact.address
  if (
    adr &&
    [adr.street, adr.city, adr.region, adr.postalCode, adr.country].some(has)
  ) {
    const parts = [
      "", // PO box
      adr.extended ?? "",
      adr.street ?? "",
      adr.city ?? "",
      adr.region ?? "",
      adr.postalCode ?? "",
      adr.country ?? "",
    ].map((p) => escapeText(p.trim()))
    lines.push(`ADR;TYPE=WORK:${parts.join(";")}`)
  }

  if (options.includeNote && has(contact.note))
    lines.push(`NOTE:${escapeText(contact.note.trim())}`)

  if (options.includePhoto && contact.photo?.base64) {
    lines.push(
      `PHOTO;ENCODING=b;TYPE=${contact.photo.type}:${contact.photo.base64}`
    )
  }

  lines.push("END:VCARD")
  return lines.map(foldLine).join(CRLF) + CRLF
}

/** Parse a `data:image/...;base64,` URL into a vCard photo. */
export function photoFromDataUrl(
  dataUrl: string | null | undefined
): VCardPhoto | null {
  if (!dataUrl) return null
  const match = /^data:image\/(png|jpe?g);base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl
  )
  if (!match) return null
  return {
    type: match[1].toLowerCase() === "png" ? "PNG" : "JPEG",
    base64: match[2],
  }
}

/** Filename-safe `first-last.vcf`. */
export function vcardFilename(firstName: string, lastName: string): string {
  const base = `${firstName} ${lastName}`
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return `${base || "contact"}.vcf`
}

/** Minimal unfolding parser — returns `[name+params, value]` pairs. Used in tests & diagnostics. */
export function parseVCardLines(
  vcard: string
): Array<{ name: string; params: string[]; value: string }> {
  return unfold(vcard)
    .split(CRLF)
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(":")
      const head = line.slice(0, idx)
      const [name, ...params] = head.split(";")
      return { name: name.toUpperCase(), params, value: line.slice(idx + 1) }
    })
}

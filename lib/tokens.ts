import { randomBytes } from "node:crypto"

import { slugify } from "@/lib/slug"

export { slugify }

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789" // no 0/o/1/l for legibility

/** URL-safe, unambiguous random token (default 10 chars ≈ 50 bits). */
export function randomToken(length = 10): string {
  const bytes = randomBytes(length)
  let out = ""
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length]
  return out
}

/** Long opaque token for invitations. */
export function secureToken(): string {
  return randomBytes(24).toString("base64url")
}

/** Public card slug: `jane-doe-k3m9x2qa`. The token suffix keeps it unique. */
export function cardSlugFor(
  firstName: string,
  lastName: string,
  token: string
) {
  const base = slugify(`${firstName} ${lastName}`, 60) || "card"
  return `${base}-${token}`
}

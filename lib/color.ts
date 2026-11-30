import { relativeLuminance } from "@/lib/qr/render"

/** Black or white text, whichever reads better on the given background. */
export function readableText(hex: string): "#FFFFFF" | "#111111" {
  return relativeLuminance(hex) > 0.4 ? "#111111" : "#FFFFFF"
}

export function safeHex(
  hex: string | null | undefined,
  fallback = "#2563EB"
): string {
  return hex && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toUpperCase() : fallback
}

/** Linear blend of two #RRGGBB colours; `t` = share of `to` (0–1). */
export function mixHex(from: string, to: string, t: number): string {
  const a = safeHex(from)
  const b = safeHex(to)
  const ch = (hex: string, i: number) =>
    parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  const out = [0, 1, 2].map((i) =>
    Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * Math.min(1, Math.max(0, t)))
      .toString(16)
      .padStart(2, "0")
  )
  return `#${out.join("")}`.toUpperCase()
}

/** A tint of `accent` that stays readable as text on a dark surface. */
export function accentOnDark(accent: string): string {
  let c = safeHex(accent)
  for (let i = 0; i < 6 && relativeLuminance(c) < 0.28; i++)
    c = mixHex(c, "#FFFFFF", 0.3)
  return c
}

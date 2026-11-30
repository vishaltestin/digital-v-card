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

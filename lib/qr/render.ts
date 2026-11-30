/**
 * Isomorphic QR renderer (browser + Node). Produces a compact, print-ready SVG
 * from the `qrcode` matrix with an optional centred logo badge. When a logo is
 * shown the error-correction level is forced to H (≈30% recovery) and the
 * modules behind the badge are cleared so edges stay crisp.
 */
import QRCode from "qrcode"

export type QrErrorLevel = "L" | "M" | "Q" | "H"

export type QrRenderOptions = {
  fgColor?: string
  bgColor?: string
  /** data:image/png;base64,... */
  logoDataUrl?: string | null
  /** Badge width as a fraction of the symbol (excluding quiet zone). */
  logoScale?: number
  /** Quiet zone in modules (spec minimum 4). */
  margin?: number
  /** Output pixel size written to width/height (SVG remains vector). */
  size?: number
  errorCorrection?: QrErrorLevel
}

export type QrMatrix = {
  size: number
  version: number
  errorCorrection: QrErrorLevel
  isDark: (row: number, col: number) => boolean
}

/** Maximum binary payload (bytes) for version 40 at each EC level. */
export const QR_BYTE_CAPACITY: Record<QrErrorLevel, number> = {
  L: 2953,
  M: 2331,
  Q: 1663,
  H: 1273,
}

const HEX = /^#([0-9a-f]{6})$/i

export function isHexColor(value: string): boolean {
  return HEX.test(value)
}

export function resolveErrorLevel(
  opts: Pick<QrRenderOptions, "logoDataUrl" | "errorCorrection">
): QrErrorLevel {
  if (opts.logoDataUrl) return "H"
  return opts.errorCorrection ?? "M"
}

export function createMatrix(
  payload: string,
  errorCorrection: QrErrorLevel
): QrMatrix {
  const bytes = new TextEncoder().encode(payload).length
  if (bytes > QR_BYTE_CAPACITY[errorCorrection]) {
    throw new Error(
      `QR payload is ${bytes} bytes, above the ${QR_BYTE_CAPACITY[errorCorrection]}-byte limit for level ${errorCorrection}.`
    )
  }
  const qr = QRCode.create(payload, { errorCorrectionLevel: errorCorrection })
  const { size, data } = qr.modules
  return {
    size,
    version: qr.version,
    errorCorrection,
    isDark: (row, col) => Boolean(data[row * size + col]),
  }
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
}

export type LogoBox = { start: number; end: number; modules: number }

/** Square region (in module coordinates) reserved for the logo badge. */
export function logoBox(matrixSize: number, scale = 0.22): LogoBox {
  let modules = Math.round(matrixSize * scale)
  if (modules % 2 !== matrixSize % 2) modules += 1 // keep perfectly centred
  const start = (matrixSize - modules) / 2
  return { start, end: start + modules, modules }
}

export function renderQrSvg(
  payload: string,
  options: QrRenderOptions = {}
): string {
  const fg =
    options.fgColor && isHexColor(options.fgColor) ? options.fgColor : "#111111"
  const bg =
    options.bgColor && isHexColor(options.bgColor) ? options.bgColor : "#FFFFFF"
  const margin = options.margin ?? 4
  const level = resolveErrorLevel(options)
  const matrix = createMatrix(payload, level)
  const n = matrix.size
  const total = n + margin * 2
  const box = options.logoDataUrl ? logoBox(n, options.logoScale ?? 0.22) : null
  const inBox = (r: number, c: number) =>
    box !== null &&
    r >= box.start &&
    r < box.end &&
    c >= box.start &&
    c < box.end

  // Merge horizontal runs into single path segments for a compact file.
  let d = ""
  for (let r = 0; r < n; r++) {
    let c = 0
    while (c < n) {
      if (matrix.isDark(r, c) && !inBox(r, c)) {
        const startCol = c
        while (c < n && matrix.isDark(r, c) && !inBox(r, c)) c++
        d += `M${startCol + margin} ${r + margin}h${c - startCol}v1h-${c - startCol}z`
      } else {
        c++
      }
    }
  }

  const px = options.size ?? 1024
  let logo = ""
  if (box && options.logoDataUrl) {
    const pad = 0.6
    const x = box.start + margin
    const inner = box.modules - pad * 2
    const href = escapeAttr(options.logoDataUrl)
    logo =
      `<rect x="${x}" y="${x}" width="${box.modules}" height="${box.modules}" rx="${(box.modules * 0.18).toFixed(2)}" fill="${bg}"/>` +
      `<image x="${x + pad}" y="${x + pad}" width="${inner}" height="${inner}" preserveAspectRatio="xMidYMid meet" href="${href}" xlink:href="${href}"/>`
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `viewBox="0 0 ${total} ${total}" width="${px}" height="${px}" shape-rendering="crispEdges">` +
    `<rect width="${total}" height="${total}" fill="${bg}"/>` +
    `<path fill="${fg}" d="${d}"/>` +
    logo +
    `</svg>`
  )
}

// ─── Scannability analysis ──────────────────────────────────────────────────

function channel(v: number) {
  const s = v / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

export function relativeLuminance(hex: string): number {
  const m = HEX.exec(hex)
  if (!m) return 0
  const int = parseInt(m[1], 16)
  const r = (int >> 16) & 255
  const g = (int >> 8) & 255
  const b = int & 255
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

export type ScanCheck = {
  id: "contrast" | "polarity" | "density" | "logo" | "print"
  label: string
  status: "pass" | "warn" | "fail"
  detail: string
}

export type ScanReport = {
  score: number
  verdict: "excellent" | "good" | "risky" | "unscannable"
  version: number
  modules: number
  payloadBytes: number
  errorCorrection: QrErrorLevel
  minPrintMm: number
  checks: ScanCheck[]
}

export function analyzeScannability(
  payload: string,
  options: QrRenderOptions = {}
): ScanReport {
  const fg =
    options.fgColor && isHexColor(options.fgColor) ? options.fgColor : "#111111"
  const bg =
    options.bgColor && isHexColor(options.bgColor) ? options.bgColor : "#FFFFFF"
  const level = resolveErrorLevel(options)
  const payloadBytes = new TextEncoder().encode(payload).length
  const checks: ScanCheck[] = []
  let matrix: QrMatrix | null = null
  try {
    matrix = createMatrix(payload, level)
  } catch (error) {
    return {
      score: 0,
      verdict: "unscannable",
      version: 0,
      modules: 0,
      payloadBytes,
      errorCorrection: level,
      minPrintMm: 0,
      checks: [
        {
          id: "density",
          label: "Payload size",
          status: "fail",
          detail: (error as Error).message,
        },
      ],
    }
  }

  const ratio = contrastRatio(fg, bg)
  checks.push({
    id: "contrast",
    label: "Colour contrast",
    status: ratio >= 4.5 ? "pass" : ratio >= 3 ? "warn" : "fail",
    detail: `${ratio.toFixed(1)}:1 — ${ratio >= 4.5 ? "reads reliably in low light" : ratio >= 3 ? "may fail on glossy print or dim screens" : "too low for most cameras"}`,
  })

  const darkOnLight = relativeLuminance(fg) < relativeLuminance(bg)
  checks.push({
    id: "polarity",
    label: "Polarity",
    status: darkOnLight ? "pass" : "warn",
    detail: darkOnLight
      ? "Dark modules on a light background"
      : "Inverted (light on dark) codes are skipped by some older Android scanners",
  })

  const v = matrix.version
  checks.push({
    id: "density",
    label: "Matrix density",
    status: v <= 17 ? "pass" : v <= 22 ? "warn" : "fail",
    detail: `Version ${v} · ${matrix.size}×${matrix.size} modules · ${payloadBytes} bytes`,
  })

  if (options.logoDataUrl) {
    const box = logoBox(matrix.size, options.logoScale ?? 0.22)
    const coverage = (box.modules * box.modules) / (matrix.size * matrix.size)
    checks.push({
      id: "logo",
      label: "Logo badge",
      status: coverage <= 0.08 ? "pass" : coverage <= 0.12 ? "warn" : "fail",
      detail: `Covers ${(coverage * 100).toFixed(1)}% of modules with level H (30%) recovery`,
    })
  }

  // 0.33 mm per module (≈4 dots at 300 dpi) is the practical print minimum for phone cameras.
  const minPrintMm = Math.ceil((matrix.size + 8) * 0.33)
  checks.push({
    id: "print",
    label: "Minimum print size",
    status: minPrintMm <= 32 ? "pass" : minPrintMm <= 40 ? "warn" : "fail",
    detail: `Print at least ${minPrintMm} mm wide (${(minPrintMm / 25.4).toFixed(2)} in)`,
  })

  const weights = { pass: 0, warn: 12, fail: 35 } as const
  const score = Math.max(
    0,
    100 - checks.reduce((sum, c) => sum + weights[c.status], 0)
  )
  const verdict = checks.some((c) => c.status === "fail")
    ? score < 40
      ? "unscannable"
      : "risky"
    : score >= 88
      ? "excellent"
      : "good"

  return {
    score,
    verdict,
    version: v,
    modules: matrix.size,
    payloadBytes,
    errorCorrection: level,
    minPrintMm,
    checks,
  }
}

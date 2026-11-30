import sharp from "sharp"

/** Rasterise a QR SVG to a crisp PNG (default 1024px, max 4096px). */
export async function svgToPng(svg: string, size = 1024): Promise<Buffer> {
  const px = Math.min(4096, Math.max(256, Math.round(size)))
  return sharp(Buffer.from(svg), { density: 300 })
    .resize(px, px, { kernel: "nearest", fit: "fill" })
    .png({ compressionLevel: 9 })
    .toBuffer()
}

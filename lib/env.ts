/** Absolute base URL used when encoding Dynamic Card QR codes and e-mail links. */
export function appUrl(): string {
  const value =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000"
  return value.replace(/\/+$/, "")
}

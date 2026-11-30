/** Absolute base URL used when encoding Dynamic Card QR codes and e-mail links. */
export function appUrl(): string {
  const value =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000"
  return value.replace(/\/+$/, "")
}

export type DomainAware = {
  customDomain?: string | null
  customDomainVerifiedAt?: Date | string | null
}

/** Hostname of the app itself (no port), used to tell app traffic from custom domains. */
export function appHost(): string {
  return new URL(appUrl()).host.toLowerCase()
}

/**
 * Base URL for public card links. A company with a verified custom domain gets
 * `https://cards.acme.com`; everyone else uses the app URL.
 */
export function cardBaseUrl(company?: DomainAware | null): string {
  if (company?.customDomain && company.customDomainVerifiedAt)
    return `https://${company.customDomain}`
  return appUrl()
}

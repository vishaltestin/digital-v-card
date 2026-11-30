import { CARD_TEMPLATE_IDS } from "@/lib/card-templates"
import { z } from "zod"

import {
  hexColor,
  imageDataUrl,
  optionalEmail,
  optionalText,
  optionalUrl,
} from "./common"

export const INDUSTRIES = [
  "Technology",
  "Financial Services",
  "Healthcare",
  "Manufacturing",
  "Retail & E-commerce",
  "Professional Services",
  "Education",
  "Media & Entertainment",
  "Real Estate",
  "Logistics",
  "Hospitality",
  "Non-profit",
  "Other",
] as const

export const slugSchema = z
  .string()
  .trim()
  .min(3, "At least 3 characters")
  .max(48, "Max 48 characters")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Lowercase letters, numbers and single dashes"
  )

export const companyIdentitySchema = z.object({
  name: z.string().trim().min(2, "Company name is required").max(120),
  slug: slugSchema,
  industry: z.enum(INDUSTRIES, { message: "Choose an industry" }),
})

export const companyBrandSchema = z.object({
  logoData: imageDataUrl(400),
  website: optionalUrl,
  accentColor: hexColor,
})

export const locationSchema = z.object({
  name: z.string().trim().min(2, "Name this office").max(80),
  line1: z.string().trim().min(3, "Street address is required").max(191),
  line2: optionalText(191),
  city: z.string().trim().min(2, "City is required").max(80),
  region: optionalText(80),
  postalCode: optionalText(20),
  country: z.string().trim().min(2, "Country is required").max(80),
})

export const companyContactSchema = z.object({
  supportEmail: optionalEmail,
  supportPhone: z.union([
    z.literal(""),
    z
      .string()
      .trim()
      .regex(/^\+?[\d\s\-().]{6,24}$/, "Enter a valid phone"),
  ]),
  location: locationSchema,
})

export const onboardingSchema = companyIdentitySchema
  .extend(companyBrandSchema.shape)
  .extend(companyContactSchema.shape)

export type OnboardingInput = z.input<typeof onboardingSchema>

export const ONBOARDING_STEPS = [
  { id: "identity", title: "Company", fields: ["name", "slug", "industry"] },
  {
    id: "brand",
    title: "Brand",
    fields: ["logoData", "website", "accentColor"],
  },
  {
    id: "contact",
    title: "Office & support",
    fields: ["supportEmail", "supportPhone", "location"],
  },
] as const

export const brandingSettingsSchema = companyIdentitySchema
  .omit({ slug: true })
  .extend(companyBrandSchema.shape)
  .extend({
    supportEmail: companyContactSchema.shape.supportEmail,
    supportPhone: companyContactSchema.shape.supportPhone,
  })

export type BrandingSettingsInput = z.input<typeof brandingSettingsSchema>

export const QR_MODES = ["VCARD", "DYNAMIC"] as const
export type QrMode = (typeof QR_MODES)[number]

export const qrDefaultsSchema = z.object({
  mode: z.enum(QR_MODES),
  fgColor: hexColor,
  bgColor: hexColor,
  showLogo: z.boolean(),
})
export type QrDefaults = z.infer<typeof qrDefaultsSchema>

export const DEFAULT_QR: QrDefaults = {
  mode: "VCARD",
  fgColor: "#111111",
  bgColor: "#FFFFFF",
  showLogo: false,
}

export const cardFieldsSchema = z.object({
  workPhone: z.boolean(),
  personalEmail: z.boolean(),
  address: z.boolean(),
  website: z.boolean(),
  linkedin: z.boolean(),
  social: z.boolean(),
  map: z.boolean(),
  bio: z.boolean(),
  photo: z.boolean(),
})
export type CardFields = z.infer<typeof cardFieldsSchema>

export const DEFAULT_CARD_FIELDS: CardFields = {
  workPhone: true,
  personalEmail: false,
  address: true,
  website: true,
  linkedin: true,
  social: true,
  map: true,
  bio: true,
  photo: true,
}

export const CARD_FIELD_LABELS: Record<
  keyof CardFields,
  { label: string; hint: string }
> = {
  workPhone: { label: "Work phone", hint: "TEL;TYPE=WORK,VOICE" },
  personalEmail: {
    label: "Personal email",
    hint: "EMAIL;TYPE=HOME — off by default for privacy",
  },
  address: {
    label: "Office address",
    hint: "ADR;TYPE=WORK from the employee's office",
  },
  website: { label: "Website", hint: "URL — employee website or company site" },
  linkedin: { label: "LinkedIn", hint: "URL;TYPE=LinkedIn" },
  social: {
    label: "Social profiles",
    hint: "X, Instagram, Facebook, YouTube — card page and .vcf X-SOCIALPROFILE",
  },
  map: {
    label: "Google Maps",
    hint: "Embedded office map with a Directions button on the card page",
  },
  bio: {
    label: "Short bio",
    hint: "Card page and .vcf NOTE only — never in the QR",
  },
  photo: {
    label: "Photo",
    hint: "Card page and .vcf PHOTO only — never in the QR",
  },
}

export const cardTemplateSchema = z.object({
  qrDefaults: qrDefaultsSchema,
  cardFields: cardFieldsSchema,
})
export type CardTemplateInput = z.infer<typeof cardTemplateSchema>

export function parseQrDefaults(value: unknown): QrDefaults {
  const parsed = qrDefaultsSchema.safeParse(value)
  return parsed.success ? parsed.data : DEFAULT_QR
}

export function parseCardFields(value: unknown): CardFields {
  const parsed = cardFieldsSchema.partial().safeParse(value)
  return parsed.success
    ? { ...DEFAULT_CARD_FIELDS, ...parsed.data }
    : DEFAULT_CARD_FIELDS
}

// ─── Card design ────────────────────────────────────────────────────────────

export const cardDesignSchema = z.object({
  template: z.enum(CARD_TEMPLATE_IDS, { message: "Pick a card design" }),
  /** Clear per-employee overrides so everyone uses the new design. */
  applyToAll: z.boolean().default(false),
})
export type CardDesignInput = z.input<typeof cardDesignSchema>

// ─── Custom domain ──────────────────────────────────────────────────────────

export const customDomainSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) =>
      v
        .replace(/^https?:\/\//, "")
        .replace(/\/.*$/, "")
        .replace(/\.$/, "")
    )
    .pipe(
      z
        .string()
        .min(4, "Enter a domain like cards.yourcompany.com")
        .max(191)
        .regex(
          /^(?=.{4,191}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/,
          "Enter a domain like cards.yourcompany.com"
        )
    ),
})
export type CustomDomainInput = z.input<typeof customDomainSchema>

/** TXT record host and value a company must publish to prove ownership. */
export function domainVerificationRecord(domain: string, token: string) {
  return { host: `_digitalfueled.${domain}`, value: `df-verify=${token}` }
}

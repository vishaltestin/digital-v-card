import { z } from "zod"

import { CARD_TEMPLATE_IDS } from "@/lib/card-templates"
import {
  countryCode,
  imageDataUrl,
  optionalEmail,
  optionalText,
  optionalUrl,
  phoneNumber,
} from "./common"

/** Optional https URL restricted to one social network's hostnames. */
export function socialUrl(hosts: string[], label: string) {
  return z.union([
    z.literal(""),
    z
      .url({ protocol: /^https$/, message: "Use the full https:// URL" })
      .max(255)
      .refine((v) => {
        // Checks keep running after a failed .url(), so guard the parse.
        let host: string
        try {
          host = new URL(v).hostname.toLowerCase().replace(/^www\.|^m\./, "")
        } catch {
          return true
        }
        return hosts.some((h) => host === h || host.endsWith(`.${h}`))
      }, `Must be ${label} URL`),
  ])
}

export const SOCIAL_FIELDS = [
  {
    key: "linkedinUrl",
    label: "LinkedIn",
    placeholder: "https://www.linkedin.com/in/…",
  },
  { key: "xUrl", label: "X (Twitter)", placeholder: "https://x.com/…" },
  {
    key: "instagramUrl",
    label: "Instagram",
    placeholder: "https://instagram.com/…",
  },
  {
    key: "facebookUrl",
    label: "Facebook",
    placeholder: "https://facebook.com/…",
  },
  {
    key: "youtubeUrl",
    label: "YouTube",
    placeholder: "https://youtube.com/@…",
  },
] as const

export const departmentSchema = z.object({
  name: z.string().trim().min(2, "Department name is required").max(80),
  code: z
    .string()
    .trim()
    .min(2, "2–16 characters")
    .max(16, "2–16 characters")
    .regex(/^[A-Za-z0-9_-]+$/, "Letters, numbers, dash or underscore"),
  description: optionalText(500),
  headId: z.string(),
})
export type DepartmentInput = z.input<typeof departmentSchema>

export const employeeSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required").max(60),
    lastName: z.string().trim().min(1, "Last name is required").max(60),
    workEmail: z.email("Enter a valid work email").max(191),
    personalEmail: optionalEmail,
    mobileCountryCode: countryCode,
    mobileNumber: phoneNumber,
    workCountryCode: countryCode,
    workNumber: phoneNumber,
    designation: z.string().trim().min(2, "Designation is required").max(120),
    departmentId: z.string(),
    officeLocationId: z.string(),
    website: optionalUrl,
    linkedinUrl: z.union([
      z.literal(""),
      z
        .url({
          protocol: /^https$/,
          message: "Use the full https://linkedin.com/in/… URL",
        })
        .regex(/linkedin\.com\//i, "Must be a linkedin.com URL"),
    ]),
    xUrl: socialUrl(["x.com", "twitter.com"], "an x.com"),
    instagramUrl: socialUrl(["instagram.com"], "an instagram.com"),
    facebookUrl: socialUrl(["facebook.com", "fb.com"], "a facebook.com"),
    youtubeUrl: socialUrl(["youtube.com", "youtu.be"], "a youtube.com"),
    avatarData: imageDataUrl(300),
    bio: optionalText(500),
    /** "" = use the company's default card design. */
    cardTemplate: z
      .union([z.literal(""), z.enum(CARD_TEMPLATE_IDS)], {
        message: "Pick a card design",
      })
      .optional(),
    isActive: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (
      v.mobileNumber &&
      !v.mobileCountryCode &&
      !v.mobileNumber.trim().startsWith("+")
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["mobileCountryCode"],
        message: "Pick a country code",
      })
    }
    if (
      v.workNumber &&
      !v.workCountryCode &&
      !v.workNumber.trim().startsWith("+")
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["workCountryCode"],
        message: "Pick a country code",
      })
    }
  })
export type EmployeeInput = z.input<typeof employeeSchema>

export const EMPTY_EMPLOYEE: EmployeeInput = {
  firstName: "",
  lastName: "",
  workEmail: "",
  personalEmail: "",
  mobileCountryCode: "+91",
  mobileNumber: "",
  workCountryCode: "+91",
  workNumber: "",
  designation: "",
  departmentId: "",
  officeLocationId: "",
  website: "",
  linkedinUrl: "",
  xUrl: "",
  instagramUrl: "",
  facebookUrl: "",
  youtubeUrl: "",
  avatarData: "",
  bio: "",
  cardTemplate: "",
  isActive: true,
}

// ─── CSV import ─────────────────────────────────────────────────────────────

export const CSV_COLUMNS = [
  "firstName",
  "lastName",
  "workEmail",
  "personalEmail",
  "mobileCountryCode",
  "mobileNumber",
  "workCountryCode",
  "workNumber",
  "designation",
  "departmentCode",
  "officeLocation",
  "website",
  "linkedinUrl",
  "xUrl",
  "instagramUrl",
  "facebookUrl",
  "youtubeUrl",
  "bio",
  "isActive",
] as const

const csvBoolean = z
  .string()
  .trim()
  .toLowerCase()
  .transform((v, ctx) => {
    if (v === "" || ["true", "yes", "1", "active", "y"].includes(v)) return true
    if (["false", "no", "0", "inactive", "n"].includes(v)) return false
    ctx.addIssue({ code: "custom", message: "Use true/false" })
    return z.NEVER
  })

export const csvRowSchema = z.object({
  firstName: z.string().trim().min(1, "firstName is required").max(60),
  lastName: z.string().trim().min(1, "lastName is required").max(60),
  workEmail: z
    .email("workEmail is not a valid email")
    .max(191)
    .transform((v) => v.toLowerCase()),
  personalEmail: optionalEmail.default(""),
  mobileCountryCode: countryCode.default(""),
  mobileNumber: phoneNumber.default(""),
  workCountryCode: countryCode.default(""),
  workNumber: phoneNumber.default(""),
  designation: z.string().trim().min(2, "designation is required").max(120),
  departmentCode: optionalText(16).default(""),
  officeLocation: optionalText(80).default(""),
  website: optionalUrl.default(""),
  linkedinUrl: optionalUrl.default(""),
  // Optional so files made from the older template leave saved profiles untouched.
  xUrl: socialUrl(["x.com", "twitter.com"], "an x.com").optional(),
  instagramUrl: socialUrl(["instagram.com"], "an instagram.com").optional(),
  facebookUrl: socialUrl(
    ["facebook.com", "fb.com"],
    "a facebook.com"
  ).optional(),
  youtubeUrl: socialUrl(
    ["youtube.com", "youtu.be"],
    "a youtube.com"
  ).optional(),
  bio: optionalText(500).default(""),
  isActive: csvBoolean.default(true),
})
export type CsvRow = z.output<typeof csvRowSchema>

export type CsvRowResult =
  | { line: number; ok: true; data: CsvRow }
  | { line: number; ok: false; errors: string[]; raw: Record<string, string> }

/** Validate parsed CSV records. `line` is the 1-based line in the file (header = 1). */
export function validateCsvRecords(
  records: Record<string, string>[]
): CsvRowResult[] {
  const seen = new Set<string>()
  return records.map((raw, idx) => {
    const line = idx + 2
    const parsed = csvRowSchema.safeParse(raw)
    if (!parsed.success) {
      return {
        line,
        ok: false as const,
        raw,
        errors: parsed.error.issues.map(
          (i) => `${i.path.join(".") || "row"}: ${i.message}`
        ),
      }
    }
    if (seen.has(parsed.data.workEmail)) {
      return {
        line,
        ok: false as const,
        raw,
        errors: [`workEmail: duplicate of an earlier row`],
      }
    }
    seen.add(parsed.data.workEmail)
    return { line, ok: true as const, data: parsed.data }
  })
}

export function missingCsvColumns(headers: string[]): string[] {
  const required = ["firstName", "lastName", "workEmail", "designation"]
  return required.filter((c) => !headers.includes(c))
}

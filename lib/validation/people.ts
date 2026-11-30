import { z } from "zod"

import {
  countryCode,
  imageDataUrl,
  optionalEmail,
  optionalText,
  optionalUrl,
  phoneNumber,
} from "./common"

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
    avatarData: imageDataUrl(300),
    bio: optionalText(500),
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
  avatarData: "",
  bio: "",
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

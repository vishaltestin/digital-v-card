import { z } from "zod"

export const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour like #2563EB")

export const optionalText = (max: number) =>
  z.string().trim().max(max, `Max ${max} characters`)

export const optionalEmail = z.union([
  z.literal(""),
  z.email("Enter a valid email").max(191),
])

export const optionalUrl = z.union([
  z.literal(""),
  z
    .url({
      protocol: /^https?$/,
      message: "Enter a full URL starting with https://",
    })
    .max(255),
])

export const countryCode = z.union([
  z.literal(""),
  z.string().regex(/^\+\d{1,4}$/, "Like +91"),
])

export const phoneNumber = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .regex(/^[\d\s\-().]{4,20}$/, "Digits, spaces and dashes only"),
])

export const imageDataUrl = (maxKb: number) =>
  z.union([
    z.literal(""),
    z
      .string()
      .regex(
        /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/,
        "Upload a PNG or JPEG image"
      )
      .refine(
        (v) => v.length <= maxKb * 1024 * 1.37,
        `Image must be under ${maxKb} KB`
      ),
  ])

/** "" → null for nullable DB columns. */
export function nullable<T extends string | null | undefined>(
  value: T
): string | null {
  if (value === undefined || value === null) return null
  const trimmed = value.trim()
  return trimmed === "" ? null : trimmed
}

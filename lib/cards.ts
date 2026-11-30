/**
 * Pure mapping from employee/company records to contact payloads.
 * Shared by the QR renderer, `.vcf` endpoints, the public card page and tests.
 */
import {
  parseCardFields,
  type CardFields,
  type QrMode,
} from "@/lib/validation/company"
import {
  buildVCard,
  composePhone,
  photoFromDataUrl,
  type VCardContact,
} from "@/lib/vcard"

export type CardEmployee = {
  firstName: string
  lastName: string
  designation: string
  workEmail: string
  personalEmail: string | null
  mobileCountryCode: string | null
  mobileNumber: string | null
  workCountryCode: string | null
  workNumber: string | null
  website: string | null
  linkedinUrl: string | null
  xUrl?: string | null
  instagramUrl?: string | null
  facebookUrl?: string | null
  youtubeUrl?: string | null
  bio: string | null
  avatarData: string | null
  cardSlug: string
  department: { name: string } | null
  officeLocation: {
    line1: string
    line2: string | null
    city: string
    region: string | null
    postalCode: string | null
    country: string
  } | null
}

export type CardCompany = {
  name: string
  website: string | null
  cardFields: unknown
}

export function employeeContact(
  employee: CardEmployee,
  company: CardCompany,
  fields: CardFields = parseCardFields(company.cardFields)
): VCardContact {
  const loc = employee.officeLocation
  return {
    firstName: employee.firstName,
    lastName: employee.lastName,
    organization: company.name,
    department: employee.department?.name ?? null,
    title: employee.designation,
    mobilePhone: composePhone(
      employee.mobileCountryCode,
      employee.mobileNumber
    ),
    workPhone: fields.workPhone
      ? composePhone(employee.workCountryCode, employee.workNumber)
      : null,
    workEmail: employee.workEmail,
    personalEmail: fields.personalEmail ? employee.personalEmail : null,
    website: fields.website ? (employee.website ?? company.website) : null,
    linkedinUrl: fields.linkedin ? employee.linkedinUrl : null,
    social: fields.social
      ? {
          x: employee.xUrl ?? null,
          instagram: employee.instagramUrl ?? null,
          facebook: employee.facebookUrl ?? null,
          youtube: employee.youtubeUrl ?? null,
        }
      : null,
    address:
      fields.address && loc
        ? {
            street: loc.line1,
            extended: loc.line2,
            city: loc.city,
            region: loc.region,
            postalCode: loc.postalCode,
            country: loc.country,
          }
        : null,
    note: fields.bio ? employee.bio : null,
    photo: fields.photo ? photoFromDataUrl(employee.avatarData) : null,
  }
}

export function dynamicCardUrl(baseUrl: string, cardSlug: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/c/${cardSlug}?src=qr`
}

/** Offline QR payload: compact vCard 3.0 without PHOTO or NOTE. */
export function offlineVCard(
  employee: CardEmployee,
  company: CardCompany
): string {
  return buildVCard(employeeContact(employee, company), {
    includePhoto: false,
    includeNote: false,
  })
}

/** Downloadable `.vcf`: includes NOTE and embedded PHOTO when enabled in card fields. */
export function downloadableVCard(
  employee: CardEmployee,
  company: CardCompany
): string {
  return buildVCard(employeeContact(employee, company), {
    includePhoto: true,
    includeNote: true,
    includeSocial: true,
  })
}

export function qrPayload(
  employee: CardEmployee,
  company: CardCompany,
  mode: QrMode,
  baseUrl: string
): string {
  return mode === "DYNAMIC"
    ? dynamicCardUrl(baseUrl, employee.cardSlug)
    : offlineVCard(employee, company)
}

/** `Engineering_EMP-0007_Jane-Doe` — used for bulk ZIP entries and single downloads. */
export function assetBaseName(employee: {
  employeeCode: string
  firstName: string
  lastName: string
  department: { name: string } | null
}): string {
  const clean = (s: string) =>
    s
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
  const dept = clean(employee.department?.name ?? "Unassigned") || "Unassigned"
  const name = clean(`${employee.firstName} ${employee.lastName}`) || "Employee"
  return `${dept}_${clean(employee.employeeCode)}_${name}`
}

/** Fields whose change alters the QR payload (bumps qrVersion). */
export const CARD_RELEVANT_FIELDS = [
  "firstName",
  "lastName",
  "designation",
  "workEmail",
  "personalEmail",
  "mobileCountryCode",
  "mobileNumber",
  "workCountryCode",
  "workNumber",
  "website",
  "linkedinUrl",
  "departmentId",
  "officeLocationId",
] as const

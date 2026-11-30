/**
 * Digital card designs. Pure data so it can be shared by validation, the
 * public card page, settings previews and the employee editor.
 */

export const CARD_TEMPLATE_IDS = [
  "classic",
  "minimal",
  "bold",
  "spotlight",
  "cover",
  "corporate",
  "elegant",
  "midnight",
] as const

export type CardTemplateId = (typeof CARD_TEMPLATE_IDS)[number]

export const DEFAULT_CARD_TEMPLATE: CardTemplateId = "classic"

/** Colours used by a design. Light designs share one palette. */
export type CardPalette = {
  page: string
  card: string
  text: string
  muted: string
  border: string
  chip: string
}

const LIGHT: CardPalette = {
  page: "#f1f5f9",
  card: "#ffffff",
  text: "#0f172a",
  muted: "#64748b",
  border: "#e2e8f0",
  chip: "#f8fafc",
}

const IVORY: CardPalette = {
  page: "#ece6dc",
  card: "#fbf8f3",
  text: "#1c1917",
  muted: "#78716c",
  border: "#e7dfd2",
  chip: "#f4eee5",
}

const NIGHT: CardPalette = {
  page: "#020617",
  card: "#0b1220",
  text: "#f1f5f9",
  muted: "#94a3b8",
  border: "#1e293b",
  chip: "#111a2e",
}

export type CardTemplateMeta = {
  id: CardTemplateId
  name: string
  description: string
  palette: CardPalette
  /** Header / hero arrangement. */
  header:
    | "banner"
    | "minimal"
    | "bold"
    | "centered"
    | "cover"
    | "stripe"
    | "elegant"
    | "midnight"
  /** Quick action style. */
  actions: "tiles" | "circles" | "pills"
  /** Contact detail list density. */
  rows: "list" | "compact"
  serif?: boolean
}

export const CARD_TEMPLATES: Record<CardTemplateId, CardTemplateMeta> = {
  classic: {
    id: "classic",
    name: "Classic",
    description: "Brand colour banner with the photo overlapping it.",
    palette: LIGHT,
    header: "banner",
    actions: "tiles",
    rows: "list",
  },
  minimal: {
    id: "minimal",
    name: "Minimal",
    description: "Plenty of white space and a thin brand line.",
    palette: LIGHT,
    header: "minimal",
    actions: "pills",
    rows: "compact",
  },
  bold: {
    id: "bold",
    name: "Bold",
    description: "Big name set on a full brand-colour block.",
    palette: LIGHT,
    header: "bold",
    actions: "tiles",
    rows: "list",
  },
  spotlight: {
    id: "spotlight",
    name: "Spotlight",
    description: "Centred photo with a brand ring and round actions.",
    palette: LIGHT,
    header: "centered",
    actions: "circles",
    rows: "list",
  },
  cover: {
    id: "cover",
    name: "Cover photo",
    description: "Large photo cover with the name over it.",
    palette: LIGHT,
    header: "cover",
    actions: "tiles",
    rows: "list",
  },
  corporate: {
    id: "corporate",
    name: "Corporate",
    description: "Badge-style layout with a brand side stripe.",
    palette: LIGHT,
    header: "stripe",
    actions: "pills",
    rows: "compact",
  },
  elegant: {
    id: "elegant",
    name: "Elegant",
    description: "Serif name on warm ivory paper.",
    palette: IVORY,
    header: "elegant",
    actions: "circles",
    rows: "compact",
    serif: true,
  },
  midnight: {
    id: "midnight",
    name: "Midnight",
    description: "Dark card with brand-colour highlights.",
    palette: NIGHT,
    header: "midnight",
    actions: "tiles",
    rows: "list",
  },
}

export function isCardTemplate(value: unknown): value is CardTemplateId {
  return (
    typeof value === "string" &&
    (CARD_TEMPLATE_IDS as readonly string[]).includes(value)
  )
}

/** Employee override wins, then the company default, then Classic. */
export function resolveCardTemplate(
  employeeTemplate: string | null | undefined,
  companyTemplate: string | null | undefined
): CardTemplateId {
  if (isCardTemplate(employeeTemplate)) return employeeTemplate
  if (isCardTemplate(companyTemplate)) return companyTemplate
  return DEFAULT_CARD_TEMPLATE
}

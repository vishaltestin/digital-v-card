import type { SVGProps } from "react"

export type SocialKind = "linkedin" | "x" | "instagram" | "facebook" | "youtube"

/** Monochrome network glyphs (lucide 1.x ships no brand icons). */
export function SocialIcon({
  kind,
  ...props
}: { kind: SocialKind } & SVGProps<SVGSVGElement>) {
  const common = {
    viewBox: "0 0 24 24",
    width: 16,
    height: 16,
    "aria-hidden": true,
    ...props,
  }
  switch (kind) {
    case "x":
      return (
        <svg {...common} fill="currentColor">
          <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" />
        </svg>
      )
    case "instagram":
      return (
        <svg
          {...common}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
        </svg>
      )
    case "facebook":
      return (
        <svg {...common} fill="currentColor">
          <path d="M14 8.5h3V4.6h-3.2C10.9 4.6 9.6 6.4 9.6 9v2H7v3.8h2.6V22h4v-7.2h3l.5-3.8H13.6V9.3c0-.5.3-.8.8-.8Z" />
        </svg>
      )
    case "youtube":
      return (
        <svg {...common} fill="currentColor">
          <path d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12c0 1.3.1 2.5.4 3.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.3-1.3.4-2.5.4-3.8s-.1-2.5-.4-3.8ZM10 15.1V8.9l5.2 3.1L10 15.1Z" />
        </svg>
      )
    case "linkedin":
      return (
        <svg {...common} fill="currentColor">
          <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4V9.75Z" />
        </svg>
      )
  }
}

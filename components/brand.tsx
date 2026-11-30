import Image from "next/image"
import Link from "next/link"

import { cn } from "@/lib/utils"

export const BRAND = {
  name: "Digital Fueled",
  tagline: "Brand Building & Storytellers",
  product: "Employee Portal & Contact QR",
  /** Sampled from the supplied logo (solid "Digital" wordmark). */
  blue: "#00339C",
  navy: "#01004C",
} as const

const MARK_SRC = "/brand/df-mark.png"
const LOGO_SRC = "/brand/digital-fueled-logo.png"

/**
 * The DF monogram from the supplied logo. On dark surfaces it sits on a small
 * white tile so the navy stroke keeps its contrast.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex size-6 shrink-0 items-center justify-center dark:rounded-md dark:bg-white dark:p-0.5",
        className
      )}
    >
      <Image
        src={MARK_SRC}
        alt=""
        width={256}
        height={256}
        className="size-full object-contain"
        priority
      />
    </span>
  )
}

/** "Digital Fueled" set in the UI face: blue + ink, adapts to dark mode. */
export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "text-[15px] leading-none font-bold tracking-[-0.03em] whitespace-nowrap",
        className
      )}
    >
      <span className="text-brand">Digital</span>{" "}
      <span className="text-brand-navy dark:text-foreground">Fueled</span>
    </span>
  )
}

/**
 * Reusable logo. `lockup` (mark + live wordmark) is the default everywhere in
 * the UI; `full` renders the original artwork with tagline on light surfaces
 * and falls back to the lockup in dark mode; `mark` is the monogram only.
 * Swap the files in /public/brand to update the artwork.
 */
export function BrandLogo({
  href = "/",
  variant = "lockup",
  className,
}: {
  href?: string | null
  variant?: "lockup" | "full" | "mark"
  className?: string
}) {
  const content =
    variant === "full" ? (
      <>
        <Image
          src={LOGO_SRC}
          alt={`${BRAND.name} — ${BRAND.tagline}`}
          width={780}
          height={271}
          className="h-10 w-auto dark:hidden"
          priority
        />
        <span className="hidden items-center gap-2 dark:inline-flex">
          <BrandMark />
          <BrandWordmark />
        </span>
      </>
    ) : variant === "mark" ? (
      <>
        <BrandMark />
        <span className="sr-only">{BRAND.name}</span>
      </>
    ) : (
      <>
        <BrandMark />
        <BrandWordmark />
      </>
    )

  const classes = cn(
    "inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
    className
  )
  if (href === null) return <span className={classes}>{content}</span>
  return (
    <Link href={href} className={classes} aria-label={BRAND.name}>
      {content}
    </Link>
  )
}

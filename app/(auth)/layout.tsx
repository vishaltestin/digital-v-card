import Image from "next/image"
import Link from "next/link"

import { BRAND, BrandMark, BrandWordmark } from "@/components/brand"

/**
 * Inverted ("concave") corner used to carve the notches into the photo panel.
 * The square is filled with the card colour except for a quarter circle.
 */
function ConcaveCorner({
  className,
  at,
}: {
  className: string
  at: "100% 100%" | "0 0"
}) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute size-8 ${className}`}
      style={{
        background: `radial-gradient(circle at ${at}, transparent 2rem, var(--card) calc(2rem + 0.5px))`,
      }}
    />
  )
}

function PhotoPanel() {
  return (
    <div className="relative hidden h-full min-h-[34rem] overflow-hidden rounded-tr-[2.5rem] rounded-bl-[2.5rem] lg:block">
      <Image
        src="/auth/networking.jpg"
        alt="A colleague taps an NFC business card against a phone to save a contact"
        fill
        priority
        sizes="(min-width: 1024px) 50vw, 0px"
        className="object-cover object-[50%_45%]"
      />
      {/* Legibility scrim behind the headline. */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-56 bg-linear-to-b from-[#01004c]/75 via-[#01004c]/35 to-transparent"
      />

      {/* Top-left notch */}
      <span
        aria-hidden
        className="absolute top-0 left-0 h-24 w-32 rounded-br-[2rem] bg-card xl:h-28 xl:w-36"
      />
      <ConcaveCorner className="top-0 left-32 xl:left-36" at="100% 100%" />
      <ConcaveCorner className="top-24 left-0 xl:top-28" at="100% 100%" />

      {/* Bottom-right notch */}
      <span
        aria-hidden
        className="absolute right-0 bottom-0 h-24 w-32 rounded-tl-[2rem] bg-card xl:h-28 xl:w-36"
      />
      <ConcaveCorner className="right-32 bottom-0 xl:right-36" at="0 0" />
      <ConcaveCorner className="right-0 bottom-24 xl:bottom-28" at="0 0" />

      <p className="absolute top-8 right-8 left-44 text-right text-[22px] leading-[1.25] font-bold tracking-[-0.02em] text-balance text-white xl:left-48 xl:text-[26px]">
        Share your card with a tap, a scan or a link — saved straight to their
        phone.
      </p>
    </div>
  )
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-svh flex-col bg-[#f4f5f7] p-3 sm:p-6 lg:p-8 dark:bg-background">
      <main className="mx-auto grid w-full max-w-[90rem] flex-1 gap-6 rounded-[1.75rem] bg-card p-4 ring-1 ring-black/[0.03] sm:p-6 lg:grid-cols-2 lg:p-10 dark:ring-white/5">
        <div className="flex flex-col items-center justify-center px-2 py-10 sm:px-8 lg:py-6">
          <div className="w-full max-w-[27rem]">
            <Link
              href="/"
              aria-label={`${BRAND.name} home`}
              className="mx-auto flex w-fit items-center gap-3 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <BrandMark className="size-11" />
              <BrandWordmark className="text-[26px]" />
            </Link>
            <div className="mt-8">{children}</div>
          </div>
        </div>
        <PhotoPanel />
      </main>
      <p className="mx-auto mt-4 max-w-[90rem] text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {BRAND.name}. Sign-ins are rate limited and
        every change is audit logged.
      </p>
    </div>
  )
}

import Link from "next/link"
import {
  BuildingIcon,
  GlobeIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  NavigationIcon,
  PhoneIcon,
  Share2Icon,
  SmartphoneIcon,
  UserRoundPlusIcon,
} from "lucide-react"

import { BrandMark } from "@/components/brand"
import { ShareCard } from "@/components/card/share-card"
import { SocialIcon } from "@/components/card/social-icon"
import { CARD_TEMPLATES, type CardTemplateMeta } from "@/lib/card-templates"
import type { CardView as CardViewModel } from "@/lib/card-view"
import { cn } from "@/lib/utils"

/*
 * One renderer, eight designs. Colours come from CSS variables set on the
 * <article>, so every design stays independent of the app's light/dark theme.
 *
 *   --card-bg  --card-text  --card-muted  --card-border  --card-chip
 *   --accent   --on-accent  --accent-ink  --accent-soft
 */

type Props = {
  view: CardViewModel
  /** Static rendering for thumbnails: no map iframe, no dialogs, inert. */
  preview?: boolean
  className?: string
}

const ROW_ICON = {
  mobile: SmartphoneIcon,
  work: PhoneIcon,
  email: MailIcon,
  personal: MailIcon,
  website: GlobeIcon,
  address: MapPinIcon,
} as const

const ACTION_ICON = {
  call: PhoneIcon,
  email: MailIcon,
  whatsapp: MessageCircleIcon,
} as const

function external(href: string) {
  return href.startsWith("http")
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {}
}

/* ─── Shared pieces ──────────────────────────────────────────────────── */

function Logo({
  view,
  className,
}: {
  view: CardViewModel
  className?: string
}) {
  return view.companyLogo ? (
    // eslint-disable-next-line @next/next/no-img-element -- inline data URL logo
    <img
      src={view.companyLogo}
      alt=""
      className={cn("size-6 rounded bg-white object-contain p-0.5", className)}
    />
  ) : (
    <span
      className={cn(
        "grid size-6 place-items-center rounded bg-white/90 text-[#0f172a]",
        className
      )}
    >
      <BuildingIcon className="size-3.5" />
    </span>
  )
}

function Avatar({
  view,
  className,
  textClassName,
}: {
  view: CardViewModel
  className?: string
  textClassName?: string
}) {
  return view.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element -- inline data URL avatar
    <img
      src={view.avatar}
      alt={view.name}
      className={cn("shrink-0 object-cover", className)}
    />
  ) : (
    <div
      role="img"
      aria-label={view.name}
      className={cn(
        "grid shrink-0 place-items-center bg-(--accent-soft) font-semibold text-(--accent-ink)",
        className
      )}
    >
      <span className={textClassName}>{view.initials}</span>
    </div>
  )
}

function SaveButton({
  view,
  className,
}: {
  view: CardViewModel
  className?: string
}) {
  return (
    <a
      href={view.vcfHref}
      className={cn(
        "flex h-12 w-full items-center justify-center gap-2 rounded-md bg-(--accent) text-sm font-semibold text-(--on-accent) transition-opacity hover:opacity-90",
        className
      )}
    >
      <UserRoundPlusIcon className="size-4" />
      Save contact
    </a>
  )
}

function ShareTrigger({
  view,
  preview,
  className,
  children,
}: {
  view: CardViewModel
  preview?: boolean
  className: string
  children: React.ReactNode
}) {
  if (preview) return <span className={className}>{children}</span>
  return (
    <ShareCard
      url={view.shareUrl}
      name={view.name}
      title={view.designation}
      className={className}
    >
      {children}
    </ShareCard>
  )
}

function Actions({
  view,
  meta,
  preview,
}: {
  view: CardViewModel
  meta: CardTemplateMeta
  preview?: boolean
}) {
  if (meta.actions === "circles") {
    const item =
      "flex w-16 flex-col items-center gap-1.5 text-[11px] font-medium"
    const dot =
      "grid size-12 place-items-center rounded-full bg-(--accent-soft) text-(--accent-ink) transition-transform group-hover:scale-105 [&_svg]:size-[18px]"
    return (
      <div className="flex justify-center gap-3">
        {view.actions.map((a) => {
          const Icon = ACTION_ICON[a.kind]
          return (
            <a
              key={a.kind}
              href={a.href}
              {...(a.external ? external(a.href) : {})}
              className={cn("group", item)}
            >
              <span className={dot}>
                <Icon />
              </span>
              {a.label}
            </a>
          )
        })}
        <ShareTrigger
          view={view}
          preview={preview}
          className={cn("group cursor-pointer", item)}
        >
          <span className={dot}>
            <Share2Icon />
          </span>
          Share
        </ShareTrigger>
      </div>
    )
  }

  if (meta.actions === "pills") {
    const pill =
      "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-(--card-border) px-3.5 text-[13px] font-medium transition-colors hover:bg-(--card-chip) [&_svg]:size-4"
    return (
      <div className="flex flex-wrap gap-2">
        {view.actions.map((a) => {
          const Icon = ACTION_ICON[a.kind]
          return (
            <a
              key={a.kind}
              href={a.href}
              {...(a.external ? external(a.href) : {})}
              className={pill}
            >
              <Icon />
              {a.label}
            </a>
          )
        })}
        <ShareTrigger view={view} preview={preview} className={pill}>
          <Share2Icon />
          Share
        </ShareTrigger>
      </div>
    )
  }

  const tile =
    "flex h-16 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border border-(--card-border) text-xs font-medium transition-colors hover:bg-(--card-chip) [&_svg]:size-[18px]"
  return (
    <div
      className="grid gap-2"
      style={{
        gridTemplateColumns: `repeat(${view.actions.length + 1}, minmax(0, 1fr))`,
      }}
    >
      {view.actions.map((a) => {
        const Icon = ACTION_ICON[a.kind]
        return (
          <a
            key={a.kind}
            href={a.href}
            {...(a.external ? external(a.href) : {})}
            className={tile}
          >
            <Icon />
            {a.label}
          </a>
        )
      })}
      <ShareTrigger view={view} preview={preview} className={tile}>
        <Share2Icon />
        Share
      </ShareTrigger>
    </div>
  )
}

function Socials({
  view,
  iconsOnly,
  className,
}: {
  view: CardViewModel
  iconsOnly?: boolean
  className?: string
}) {
  if (!view.socials.length) return null
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {view.socials.map((s) => (
        <a
          key={s.kind}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${view.name} on ${s.label}`}
          className={cn(
            "inline-flex items-center gap-2 border border-(--card-border) text-[13px] font-medium text-(--card-muted) transition-colors hover:bg-(--card-chip) hover:text-(--card-text)",
            iconsOnly
              ? "size-10 justify-center rounded-full"
              : "h-9 rounded-md px-3"
          )}
        >
          <SocialIcon kind={s.kind} className="size-4" />
          {iconsOnly ? null : s.label}
        </a>
      ))}
    </div>
  )
}

function Rows({ view, meta }: { view: CardViewModel; meta: CardTemplateMeta }) {
  if (meta.rows === "compact") {
    return (
      <dl className="mx-5 divide-y divide-(--card-border) border-y border-(--card-border) text-[13px]">
        {view.rows.map((r) => (
          <div
            key={`${r.kind}-${r.value}`}
            className="grid grid-cols-[5.5rem_1fr] gap-3 py-2.5"
          >
            <dt className="text-(--card-muted)">{r.label}</dt>
            <dd className="min-w-0">
              <a
                href={r.href}
                {...external(r.href)}
                className={cn(
                  "break-words hover:underline hover:underline-offset-2",
                  r.mono && "font-mono tabular-nums"
                )}
              >
                {r.value}
              </a>
            </dd>
          </div>
        ))}
      </dl>
    )
  }
  return (
    <ul className="divide-y divide-(--card-border) border-y border-(--card-border)">
      {view.rows.map((r) => {
        const Icon = ROW_ICON[r.kind]
        return (
          <li key={`${r.kind}-${r.value}`}>
            <a
              href={r.href}
              {...external(r.href)}
              className="flex items-start gap-3 px-5 py-3 transition-colors hover:bg-(--card-chip)"
            >
              <Icon className="mt-0.5 size-4 shrink-0 text-(--card-muted)" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-(--card-muted)">
                  {r.label}
                </span>
                <span
                  className={cn(
                    "block text-sm break-words",
                    r.mono && "font-mono tabular-nums"
                  )}
                >
                  {r.value}
                </span>
              </span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

function MapBlock({
  view,
  preview,
}: {
  view: CardViewModel
  preview?: boolean
}) {
  if (!view.map) return null
  const { map } = view
  return (
    <section className="px-5 pt-5" aria-label="Office location">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">{map.name}</p>
          <p className="truncate text-xs text-(--card-muted)">{map.place}</p>
        </div>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${map.query}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-(--card-border) px-3 text-xs font-medium transition-colors hover:bg-(--card-chip)"
        >
          <NavigationIcon className="size-3.5" />
          Directions
        </a>
      </div>
      <div className="relative mt-3 h-40 overflow-hidden rounded-md border border-(--card-border) bg-(--card-chip)">
        {preview ? (
          <div className="absolute inset-0 grid place-items-center">
            <MapPinIcon className="size-6 text-(--accent-ink)" />
          </div>
        ) : (
          <>
            <span className="absolute inset-0 grid place-items-center text-xs text-(--card-muted)">
              Loading Google Maps…
            </span>
            <iframe
              title={`Map of ${map.address}`}
              src={`https://maps.google.com/maps?q=${map.query}&z=15&output=embed`}
              className="relative block h-full w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </>
        )}
      </div>
    </section>
  )
}

function Footer({ view }: { view: CardViewModel }) {
  return (
    <footer className="mt-6 border-t border-(--card-border) px-5 py-4 text-xs text-(--card-muted)">
      {view.support ? (
        <p>
          {view.companyName} support:{" "}
          {view.support.email ? (
            <a
              href={`mailto:${view.support.email}`}
              className="underline underline-offset-2"
            >
              {view.support.email}
            </a>
          ) : null}
          {view.support.email && view.support.phone ? " · " : null}
          {view.support.phone ? (
            <a
              href={`tel:${view.support.phone.replace(/[^\d+]/g, "")}`}
              className="font-mono underline underline-offset-2"
            >
              {view.support.phone}
            </a>
          ) : null}
        </p>
      ) : null}
      <Link
        href="/"
        className="mt-3 flex w-fit items-center gap-1.5 hover:text-(--card-text)"
      >
        <BrandMark className="size-3.5" />
        Digital card by Digital Fueled
      </Link>
    </footer>
  )
}

function Bio({ view, className }: { view: CardViewModel; className?: string }) {
  if (!view.bio) return null
  return (
    <p
      className={cn(
        "text-sm leading-relaxed text-(--card-text) opacity-80",
        className
      )}
    >
      {view.bio}
    </p>
  )
}

function Subline({ view }: { view: CardViewModel }) {
  return <>{[view.department, view.companyName].filter(Boolean).join(" · ")}</>
}

/* ─── Headers ────────────────────────────────────────────────────────── */

function Header({
  view,
  meta,
}: {
  view: CardViewModel
  meta: CardTemplateMeta
}) {
  switch (meta.header) {
    case "minimal":
      return (
        <div className="border-t-4 border-(--accent) px-6 pt-6">
          <div className="flex items-center gap-2 text-xs text-(--card-muted)">
            <Logo view={view} className="size-5 ring-1 ring-(--card-border)" />
            {view.companyName}
          </div>
          <div className="mt-8 flex items-center gap-4">
            <Avatar view={view} className="size-16 rounded-xl text-lg" />
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight">
                {view.name}
              </h1>
              <p className="text-sm font-medium text-(--accent-ink)">
                {view.designation}
              </p>
              {view.department ? (
                <p className="text-sm text-(--card-muted)">{view.department}</p>
              ) : null}
            </div>
          </div>
        </div>
      )

    case "bold":
      return (
        <div className="bg-(--accent) px-6 pt-5 pb-8 text-(--on-accent)">
          <div className="flex items-center gap-2 text-sm font-medium opacity-90">
            <Logo view={view} />
            {view.companyName}
          </div>
          <Avatar
            view={view}
            className="mt-8 size-20 rounded-xl text-2xl ring-2 ring-white/40"
          />
          <h1 className="mt-5 text-[2rem] leading-[1.1] font-bold tracking-tight">
            {view.name}
          </h1>
          <p className="mt-1.5 text-[15px] font-medium opacity-90">
            {view.designation}
          </p>
          {view.department ? (
            <p className="text-sm opacity-75">{view.department}</p>
          ) : null}
        </div>
      )

    case "centered":
      return (
        <div className="text-center">
          <div className="flex h-28 items-start justify-center bg-(--accent-soft) pt-4">
            <span className="flex items-center gap-2 text-xs font-medium text-(--accent-ink)">
              <Logo view={view} className="size-5" />
              {view.companyName}
            </span>
          </div>
          <Avatar
            view={view}
            className="mx-auto -mt-12 size-24 rounded-full text-2xl ring-4 ring-(--accent) ring-offset-4 ring-offset-(--card-bg)"
          />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">
            {view.name}
          </h1>
          <p className="text-sm font-medium text-(--accent-ink)">
            {view.designation}
          </p>
          <p className="text-sm text-(--card-muted)">
            <Subline view={view} />
          </p>
        </div>
      )

    case "cover":
      return (
        <div className="relative aspect-[4/3.4] overflow-hidden bg-(--accent)">
          {view.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element -- inline data URL avatar
            <img
              src={view.avatar}
              alt={view.name}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <span
              aria-hidden
              className="absolute inset-0 grid place-items-center pb-16 text-[7rem] font-bold tracking-tight text-(--on-accent) opacity-25"
            >
              {view.initials}
            </span>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 via-black/35 to-transparent px-6 pt-20 pb-6 text-white">
            <h1 className="text-[1.9rem] leading-tight font-bold tracking-tight">
              {view.name}
            </h1>
            <p className="text-[15px] opacity-90">{view.designation}</p>
          </div>
          <span className="absolute top-4 left-4 flex items-center gap-2 rounded-full bg-white/95 py-1 pr-3 pl-1 text-xs font-medium text-[#0f172a]">
            <Logo view={view} className="size-5 rounded-full" />
            {view.companyName}
          </span>
        </div>
      )

    case "stripe":
      return (
        <div className="px-6 pt-6">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Logo
                view={view}
                className="size-7 ring-1 ring-(--card-border)"
              />
              {view.companyName}
            </span>
            {view.department ? (
              <span className="rounded-full bg-(--accent-soft) px-2.5 py-0.5 text-[11px] font-medium text-(--accent-ink)">
                {view.department}
              </span>
            ) : null}
          </div>
          <div className="mt-6 flex items-center gap-4 rounded-lg border border-(--card-border) bg-(--card-chip) p-4">
            <Avatar view={view} className="size-16 rounded-md text-lg" />
            <div className="min-w-0">
              <p className="font-mono text-[10px] tracking-[0.14em] text-(--card-muted) uppercase">
                Business card
              </p>
              <h1 className="text-xl font-semibold tracking-tight">
                {view.name}
              </h1>
              <p className="text-sm text-(--card-muted)">{view.designation}</p>
            </div>
          </div>
        </div>
      )

    case "elegant":
      return (
        <div className="px-6 pt-8 text-center">
          <p className="flex items-center justify-center gap-3 text-[11px] font-medium tracking-[0.22em] text-(--card-muted) uppercase">
            <span className="h-px w-8 bg-(--card-border)" />
            {view.companyName}
            <span className="h-px w-8 bg-(--card-border)" />
          </p>
          <div className="mx-auto mt-8 w-fit rounded-full border border-(--accent-ink) p-1.5">
            <Avatar
              view={view}
              className="size-24 rounded-full"
              textClassName="font-serif text-3xl font-medium"
            />
          </div>
          <h1 className="mt-6 font-serif text-[2rem] leading-tight font-semibold tracking-[-0.01em]">
            {view.name}
          </h1>
          <p className="mt-2 text-[11px] font-medium tracking-[0.2em] text-(--accent-ink) uppercase">
            {view.designation}
          </p>
          {view.department ? (
            <p className="mt-1 text-sm text-(--card-muted)">
              {view.department}
            </p>
          ) : null}
          <span className="mx-auto mt-6 block h-px w-12 bg-(--accent-ink)" />
        </div>
      )

    case "midnight":
      return (
        <div className="px-6 pt-6">
          <div className="flex items-center gap-2 text-sm font-medium text-(--card-muted)">
            <Logo view={view} />
            {view.companyName}
          </div>
          <div className="mt-8 flex items-center gap-4">
            <Avatar
              view={view}
              className="size-20 rounded-full text-2xl ring-2 ring-(--accent-ink) ring-offset-4 ring-offset-(--card-bg)"
            />
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight">
                {view.name}
              </h1>
              <p className="text-sm font-medium text-(--accent-ink)">
                {view.designation}
              </p>
              {view.department ? (
                <p className="text-sm text-(--card-muted)">{view.department}</p>
              ) : null}
            </div>
          </div>
        </div>
      )

    case "banner":
    default:
      return (
        <>
          <div className="h-24 bg-(--accent)">
            <div className="flex items-center gap-2 px-5 pt-4 text-(--on-accent)">
              <Logo view={view} />
              <span className="text-sm font-medium">{view.companyName}</span>
            </div>
          </div>
          <div className="-mt-10 px-5">
            <Avatar
              view={view}
              className="size-20 rounded-full border-4 border-(--card-bg) text-xl"
            />
            <h1 className="mt-3 text-2xl font-semibold tracking-tight">
              {view.name}
            </h1>
            <p className="text-sm opacity-80">{view.designation}</p>
            <p className="text-sm text-(--card-muted)">
              <Subline view={view} />
            </p>
          </div>
        </>
      )
  }
}

/* ─── Card ───────────────────────────────────────────────────────────── */

export function CardView({ view, preview, className }: Props) {
  const meta = CARD_TEMPLATES[view.template]
  const p = meta.palette
  const centered = meta.header === "centered" || meta.header === "elegant"
  const vars = {
    "--card-bg": p.card,
    "--card-text": p.text,
    "--card-muted": p.muted,
    "--card-border": p.border,
    "--card-chip": p.chip,
    "--accent": view.accent,
    "--on-accent": view.onAccent,
    "--accent-ink": view.accentInk,
    "--accent-soft": view.accentSoft,
  } as React.CSSProperties

  return (
    <article
      data-card-template={view.template}
      style={vars}
      inert={preview || undefined}
      className={cn(
        "relative overflow-hidden bg-(--card-bg) text-(--card-text)",
        meta.header === "stripe" && "border-l-[6px] border-(--accent)",
        preview && "pointer-events-none select-none",
        className
      )}
    >
      <Header view={view} meta={meta} />

      <div className="px-5 pt-5">
        <Bio view={view} className={cn("mb-5", centered && "text-center")} />
        <SaveButton
          view={view}
          className={cn(
            meta.actions === "pills" && "rounded-full",
            meta.header === "elegant" && "rounded-full tracking-wide"
          )}
        />
        <div className="mt-3">
          <Actions view={view} meta={meta} preview={preview} />
        </div>
        <Socials
          view={view}
          iconsOnly={meta.actions === "circles"}
          className={cn("mt-5", centered && "justify-center")}
        />
      </div>

      <div className="mt-6">
        <Rows view={view} meta={meta} />
      </div>
      <MapBlock view={view} preview={preview} />
      <Footer view={view} />
    </article>
  )
}

export function cardPageBackground(view: CardViewModel) {
  return CARD_TEMPLATES[view.template].palette.page
}

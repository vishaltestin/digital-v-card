import {
  BarChart3Icon,
  BuildingIcon,
  CheckIcon,
  GlobeIcon,
  LayoutGridIcon,
  LockIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  NfcIcon,
  PhoneIcon,
  PrinterIcon,
  SettingsIcon,
  Share2Icon,
  SmartphoneIcon,
  UserPlusIcon,
  UsersIcon,
} from "lucide-react"

import { BrandMark } from "@/components/brand"
import { SocialIcon, type SocialKind } from "@/components/card/social-icon"
import { cn } from "@/lib/utils"

/*
 * Illustrative product UI rendered in HTML so it stays crisp at every size
 * and in both themes. Numbers are sample data from the demo workspace.
 */

const TREND = [9, 12, 10, 14, 13, 17, 15, 19, 16, 21, 20, 24, 22, 27]

function sparkPath(values: number[], w: number, h: number) {
  const max = Math.max(...values)
  const min = Math.min(...values)
  const step = w / (values.length - 1)
  return values
    .map((v, i) => {
      const x = i * step
      const y = h - ((v - min) / (max - min || 1)) * (h - 4) - 2
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(" ")
}

export function Sparkline({
  className,
  values = TREND,
}: {
  className?: string
  values?: number[]
}) {
  return (
    <svg
      viewBox="0 0 120 36"
      className={cn("h-9 w-full", className)}
      aria-hidden
      preserveAspectRatio="none"
    >
      <path
        d={sparkPath(values, 120, 36)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Avatar({
  initials,
  className,
}: {
  initials: string
  className?: string
}) {
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full bg-brand-subtle font-semibold text-primary",
        className
      )}
    >
      {initials}
    </span>
  )
}

const SIDEBAR = [
  [LayoutGridIcon, "Overview"],
  [UsersIcon, "Employees"],
  [BuildingIcon, "Departments"],
  [PrinterIcon, "QR & Print"],
  [BarChart3Icon, "Analytics"],
  [SettingsIcon, "Settings"],
] as const

/** Employee profile screen used in the hero. */
export function DashboardMock({ qrSvg }: { qrSvg: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-black/5 bg-white text-left text-slate-900 shadow-[0_30px_60px_-30px_rgba(2,12,40,0.55)]">
      <div className="flex h-9 items-center gap-1.5 border-b border-slate-200 bg-slate-50 px-3">
        <span className="size-2.5 rounded-full bg-slate-300" />
        <span className="size-2.5 rounded-full bg-slate-300" />
        <span className="size-2.5 rounded-full bg-slate-300" />
        <span className="mx-auto flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-0.5 font-mono text-[10px] text-slate-500">
          <LockIcon className="size-2.5" />
          app.digitalfueled.com/dashboard/employees
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[11rem_1fr]">
        <aside className="hidden border-r border-slate-200 bg-slate-50 p-3 md:block">
          <div className="flex items-center gap-2 px-1.5 pb-4">
            <BrandMark className="size-5" />
            <span className="text-[12px] font-bold tracking-tight">
              <span className="text-[#00339c]">Digital</span>{" "}
              <span className="text-[#01004c]">Fueled</span>
            </span>
          </div>
          <ul className="grid gap-0.5 text-[12px]">
            {SIDEBAR.map(([Icon, label]) => (
              <li
                key={label}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-slate-600",
                  label === "Employees" &&
                    "bg-[#eef3fc] font-medium text-[#00339c]"
                )}
              >
                <Icon className="size-3.5" />
                {label}
              </li>
            ))}
          </ul>
        </aside>
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar initials="AI" className="size-10 text-[13px]" />
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold">
                  Ananya Iyer
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  Engineering Manager ·{" "}
                  <span className="font-mono">EMP-0003</span>
                </p>
              </div>
            </div>
            <div className="hidden items-center gap-1.5 sm:flex lg:hidden">
              <span className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] text-slate-700">
                Share card
              </span>
              <span className="rounded-md bg-[#00339c] px-2.5 py-1 text-[11px] font-medium text-white">
                Edit profile
              </span>
            </div>
          </div>
          <div className="flex gap-4 border-b border-slate-200 px-4 text-[11px] sm:px-5">
            {["Profile", "Digital card", "Share & NFC", "Analytics"].map(
              (t, i) => (
                <span
                  key={t}
                  className={cn(
                    "border-b-2 border-transparent py-2 text-slate-500",
                    i === 1 && "border-[#00339c] font-medium text-slate-900"
                  )}
                >
                  {t}
                </span>
              )
            )}
          </div>
          <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:p-5">
            <div className="grid content-start gap-3">
              <dl className="grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200">
                {[
                  ["Card views", "128"],
                  ["Saves", "61"],
                  ["NFC taps", "23"],
                ].map(([k, v]) => (
                  <div key={k} className="px-3 py-2">
                    <dt className="text-[10px] tracking-wide text-slate-500 uppercase">
                      {k}
                    </dt>
                    <dd className="mt-0.5 font-mono text-[15px] font-semibold tabular-nums">
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="rounded-lg border border-slate-200">
                {[
                  [PhoneIcon, "Mobile", "+91 98200 11223"],
                  [MailIcon, "Email", "ananya.iyer@digitalfueled.demo"],
                  [MapPinIcon, "Office", "Bengaluru · Indiranagar"],
                  [
                    GlobeIcon,
                    "Card link",
                    "cards.digitalfueled.in/ananya-iyer",
                  ],
                ].map(([Icon, k, v]) => {
                  const I = Icon as typeof PhoneIcon
                  return (
                    <div
                      key={k as string}
                      className="flex items-center gap-2.5 border-b border-slate-100 px-3 py-2 text-[11px] last:border-0"
                    >
                      <I className="size-3.5 text-slate-400" />
                      <span className="w-14 text-slate-500">{k as string}</span>
                      <span className="truncate font-medium">
                        {v as string}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="hidden w-40 rounded-lg border border-slate-200 p-3 sm:block">
              <div
                className="aspect-square w-full [&_svg]:h-full [&_svg]:w-full"
                aria-hidden
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
              <p className="mt-2 text-center text-[10px] text-slate-500">
                Instant vCard · v3
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Small floating stat card overlapping the hero screenshot. */
export function FloatingScans({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "w-48 rounded-xl border border-black/5 bg-white p-3.5 text-left text-slate-900 shadow-[0_18px_40px_-20px_rgba(2,12,40,0.5)]",
        className
      )}
    >
      <p className="text-[11px] text-slate-500">Scans this week</p>
      <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums">
        248
      </p>
      <Sparkline className="mt-1 text-[#00339c]" />
      <p className="mt-1 text-[10px] text-emerald-700">+19% vs last week</p>
    </div>
  )
}

export function FloatingSaved({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "w-56 rounded-xl border border-black/5 bg-white p-3.5 text-left text-slate-900 shadow-[0_18px_40px_-20px_rgba(2,12,40,0.5)]",
        className
      )}
    >
      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#00339c]">
        <UserPlusIcon className="size-3.5" />
        Contact saved
      </p>
      <dl className="mt-2 grid gap-1 text-[11px]">
        {[
          ["Card", "Ananya Iyer"],
          ["Channel", "NFC tap"],
          ["Device", "iPhone"],
          ["When", "Just now"],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2">
            <dt className="text-slate-500">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/* ─── Bento fragments ─────────────────────────────────────────────────── */

const SOCIALS: SocialKind[] = ["linkedin", "x", "instagram", "youtube"]

export function ProfileFragment() {
  return (
    <div className="w-full max-w-xs rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-[12px] font-medium">
          <span className="grid size-6 place-items-center rounded-md bg-foreground text-[11px] font-bold text-background">
            M
          </span>
          Digital Fueled
        </span>
        <span className="rounded-full border border-success-border bg-success-subtle px-2 py-0.5 text-[10px] text-success">
          Active
        </span>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Avatar initials="AI" className="size-12 text-sm" />
        <div>
          <p className="text-[15px] font-semibold">Ananya Iyer</p>
          <p className="text-[12px] text-muted-foreground">
            Engineering Manager
          </p>
        </div>
      </div>
      <div className="mt-4 flex gap-1.5">
        {SOCIALS.map((k) => (
          <span
            key={k}
            className="grid size-8 place-items-center rounded-md border bg-background text-ink-2"
          >
            <SocialIcon kind={k} width={14} height={14} />
          </span>
        ))}
      </div>
    </div>
  )
}

export function ActionsFragment() {
  return (
    <div className="grid w-full max-w-xs gap-2">
      <div className="grid grid-cols-3 gap-2">
        {[
          [PhoneIcon, "Call"],
          [MessageCircleIcon, "WhatsApp"],
          [MailIcon, "Email"],
        ].map(([Icon, label]) => {
          const I = Icon as typeof PhoneIcon
          return (
            <span
              key={label as string}
              className="flex flex-col items-center gap-1 rounded-lg border bg-card py-2.5 text-[11px] text-ink-2"
            >
              <I className="size-4 text-foreground" />
              {label as string}
            </span>
          )
        })}
      </div>
      <span className="flex items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-[12px] font-medium text-primary-foreground">
        <UserPlusIcon className="size-4" />
        Save contact
      </span>
      <span className="flex items-center gap-2 self-start rounded-lg border bg-card px-3 py-2 text-[11px]">
        <CheckIcon className="size-3.5 text-success" />
        <span className="font-mono">ananya-iyer.vcf</span>
        <span className="text-muted-foreground">added to Contacts</span>
      </span>
    </div>
  )
}

export function QrFragment({ qrSvg }: { qrSvg: string }) {
  return (
    <div className="w-40 rounded-xl border bg-card p-3">
      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
        <span className="font-medium text-foreground">Ananya Iyer</span>
        <span className="font-mono">EMP-0003</span>
      </div>
      <div
        className="mt-2 aspect-square rounded-md bg-white p-1.5 [&_svg]:h-full [&_svg]:w-full"
        aria-hidden
        dangerouslySetInnerHTML={{ __html: qrSvg }}
      />
    </div>
  )
}

export function NfcFragment() {
  return (
    <div className="relative grid size-44 place-items-center" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="absolute rounded-full border border-brand-border"
          style={{ inset: `${i * 22}px` }}
        />
      ))}
      <span className="relative grid size-12 place-items-center rounded-full bg-primary text-primary-foreground">
        <NfcIcon className="size-5" />
      </span>
      <span className="absolute top-3 left-0 flex items-center gap-1.5 rounded-full border bg-card px-2 py-1 text-[10px]">
        <SmartphoneIcon className="size-3" /> iPhone
      </span>
      <span className="absolute right-0 bottom-5 flex items-center gap-1.5 rounded-full border bg-card px-2 py-1 text-[10px]">
        <SmartphoneIcon className="size-3" /> Android
      </span>
    </div>
  )
}

export function DomainFragment() {
  return (
    <div className="grid w-full max-w-[15rem] gap-2">
      <span className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 font-mono text-[11px]">
        <LockIcon className="size-3 text-muted-foreground" />
        <span className="truncate">
          cards.digitalfueled.in/
          <span className="text-primary">ananya-iyer</span>
        </span>
      </span>
      <div className="rounded-lg border bg-card text-[10px]">
        {[
          ["CNAME", "cards", "Verified"],
          ["TXT", "_digitalfueled", "Verified"],
        ].map(([type, host, status]) => (
          <div
            key={type}
            className="grid grid-cols-[3rem_1fr_auto] items-center gap-2 border-b px-3 py-1.5 last:border-0"
          >
            <span className="font-mono text-muted-foreground">{type}</span>
            <span className="truncate font-mono">{host}</span>
            <span className="flex items-center gap-1 text-success">
              <CheckIcon className="size-3" />
              {status}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Tilted app screen for the closing CTA band. */
export function IsometricMock({ qrSvg }: { qrSvg: string }) {
  return (
    <div
      className="pointer-events-none select-none [perspective:1600px]"
      aria-hidden
    >
      <div className="origin-top-left [transform:rotateX(52deg)_rotateZ(-38deg)] [transform-style:preserve-3d]">
        <div className="w-[34rem] rounded-xl border border-white/20 bg-white p-4 text-slate-900 shadow-[0_40px_60px_-30px_rgba(0,0,0,0.6)]">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <span className="flex items-center gap-2 text-[13px] font-bold">
              <BrandMark className="size-5" />
              <span className="text-[#00339c]">Digital</span>
              <span className="-ml-1 text-[#01004c]">Fueled</span>
            </span>
            <span className="rounded-md bg-[#00339c] px-2.5 py-1 text-[11px] text-white">
              Add employee
            </span>
          </div>
          <div className="mt-3 grid grid-cols-[1fr_8rem] gap-3">
            <div className="rounded-lg border border-slate-200">
              {[
                ["EMP-0001", "Ishita Rao", "Leadership"],
                ["EMP-0003", "Ananya Iyer", "Engineering"],
                ["EMP-0005", "Rohan Mehta", "Sales"],
                ["EMP-0011", "Priya Nair", "Operations"],
                ["EMP-0012", "Dev Malhotra", "Engineering"],
              ].map(([code, name, dept]) => (
                <div
                  key={code}
                  className="grid grid-cols-[4.5rem_1fr_auto] gap-2 border-b border-slate-100 px-3 py-2 text-[11px] last:border-0"
                >
                  <span className="font-mono text-slate-500">{code}</span>
                  <span className="font-medium">{name}</span>
                  <span className="text-slate-500">{dept}</span>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-slate-200 p-2">
              <div
                className="aspect-square [&_svg]:h-full [&_svg]:w-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
              <p className="mt-1.5 flex items-center justify-center gap-1 text-[10px] text-slate-500">
                <Share2Icon className="size-3" /> Share card
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

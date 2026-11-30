import Link from "next/link"
import {
  ArrowRightIcon,
  CheckIcon,
  MinusIcon,
  SmartphoneIcon,
  WifiOffIcon,
} from "lucide-react"

import { auth } from "@/auth"
import { BRAND, BrandLogo } from "@/components/brand"
import { HeroPreview } from "@/components/marketing/hero-preview"
import { ThemeToggle } from "@/components/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { appUrl } from "@/lib/env"
import { buildVCard } from "@/lib/vcard"

const demoContact = {
  firstName: "Meera",
  lastName: "Kapoor",
  organization: "Northwind Labs",
  department: "Engineering",
  title: "Staff Software Engineer",
  mobilePhone: "+919810012345",
  workPhone: "+911140506000",
  workEmail: "meera.kapoor@northwind.dev",
  website: "https://northwind.dev",
  address: {
    street: "14 Barakhamba Road",
    city: "New Delhi",
    region: "Delhi",
    postalCode: "110001",
    country: "India",
  },
}

const NAV = [
  ["#modes", "QR modes"],
  ["#product", "Product"],
  ["#how", "How it works"],
  ["#pricing", "Pricing"],
] as const

const MODES = [
  {
    tag: "Default",
    title: "Instant vCard QR",
    body: "The whole contact lives inside the code. iPhone Camera, Android Camera and Google Lens open the native Add Contact sheet with every field filled in.",
    points: [
      "Works offline, no network round-trip",
      "RFC 2426 vCard 3.0 with CRLF line endings",
      "No photo bytes, so modules stay crisp at 25 mm",
    ],
  },
  {
    tag: "Trackable",
    title: "Dynamic card QR",
    body: "Encodes a short link to a mobile card page with one-tap Save Contact, call, email and WhatsApp actions.",
    points: [
      "Edits go live without reprinting",
      "Scan and save counts per employee",
      "Deactivated people return a 410 page instantly",
    ],
  },
]

const DIRECTORY = [
  ["EMP-0003", "Ananya Iyer", "Engineering", "Active"],
  ["EMP-0005", "Rohan Mehta", "Sales", "Active"],
  ["EMP-0008", "Karan Gill", "Operations", "Inactive"],
  ["EMP-0011", "Priya Nair", "Leadership", "Active"],
] as const

const AUDIT = [
  ["09:42", "hr@meridian", "employee.update", "EMP-0003"],
  ["09:18", "admin@meridian", "template.update", "Card template"],
  ["08:55", "hr@meridian", "employee.import", "12 rows"],
] as const

const SPARK = [4, 6, 5, 9, 8, 12, 10, 14, 13, 17, 15, 19, 18, 22]

type Cell = boolean | string
const PLANS = [
  { name: "Starter", price: "₹0", unit: "forever", cta: "Start free" },
  {
    name: "Team",
    price: "₹1,499",
    unit: "per month",
    cta: "Start with Team",
    recommended: true,
  },
  { name: "Enterprise", price: "Custom", unit: "annual", cta: "Talk to us" },
] as const

const PLAN_ROWS: Array<[string, Cell, Cell, Cell]> = [
  ["Employees", "Up to 25", "Up to 500", "Unlimited"],
  ["Instant vCard QR", true, true, true],
  ["Dynamic card pages", true, true, true],
  ["CSV import and export", true, true, true],
  ["Bulk ZIP and A4 badge printing", false, true, true],
  ["Scan analytics", "7 days", "30 days", "30 days + export"],
  ["Roles", "Admin only", "Admin, HR, Viewer", "Admin, HR, Viewer"],
  ["Audit log retention", "30 days", "1 year", "Custom"],
  ["Multiple companies", false, false, true],
]

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
      {children}
    </p>
  )
}

function PlanCell({ value }: { value: Cell }) {
  if (value === true)
    return (
      <CheckIcon className="mx-auto size-4 text-foreground" aria-label="Yes" />
    )
  if (value === false)
    return (
      <MinusIcon
        className="mx-auto size-4 text-muted-foreground/50"
        aria-label="No"
      />
    )
  return <span className="text-[13px] text-ink-2">{value}</span>
}

export default async function LandingPage() {
  const session = await auth()
  const signedIn = Boolean(session?.user)
  const primaryHref = signedIn ? "/dashboard" : "/sign-up"
  const vcard = buildVCard(demoContact)
  const vcardLines = vcard.trimEnd().split("\r\n")
  const cardBase = appUrl().replace(/^https?:\/\//, "")

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="mx-auto grid h-14 max-w-6xl grid-cols-[1fr_auto] items-center px-6 md:grid-cols-[1fr_auto_1fr]">
          <BrandLogo />
          <nav
            aria-label="Main"
            className="hidden items-center gap-1 text-[13px] md:flex"
          >
            {NAV.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="rounded-md px-3 py-1.5 text-ink-2 transition-colors hover:bg-muted hover:text-foreground"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center justify-end gap-1.5">
            <span className="hidden sm:contents">
              <ThemeToggle />
            </span>
            {signedIn ? (
              <Button asChild size="sm">
                <Link href="/dashboard">Open dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/sign-in">Sign in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/sign-up">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="bg-hairline-grid border-b">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:py-24">
            <div>
              <Eyebrow>Employee portal · Native contact QR</Eyebrow>
              <h1 className="mt-5 max-w-xl text-4xl leading-[1.08] font-semibold tracking-[-0.035em] text-foreground sm:text-5xl">
                Scan the badge.
                <br />
                <span className="text-ink-2">The contact saves itself.</span>
              </h1>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink-2">
                Every employee gets a QR code that opens the phone&apos;s own
                Add Contact sheet, plus a directory, badges and scan analytics.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <Button asChild size="lg" className="h-10 px-4">
                  <Link href={primaryHref}>
                    {signedIn ? "Go to dashboard" : "Create your workspace"}
                    <ArrowRightIcon data-icon="inline-end" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-10 px-4"
                >
                  <a href="#modes">Compare QR modes</a>
                </Button>
              </div>
              <dl className="mt-12 grid max-w-md grid-cols-3 divide-x border-y">
                {[
                  ["Format", "vCard 3.0"],
                  ["Taps to save", "1"],
                  ["Network", "Not needed"],
                ].map(([label, value]) => (
                  <div key={label} className="px-4 py-3 first:pl-0">
                    <dt className="text-2xs tracking-[0.06em] text-muted-foreground uppercase">
                      {label}
                    </dt>
                    <dd className="mt-1 font-mono text-sm font-medium tabular-nums">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="min-w-0">
              <HeroPreview cardBase={cardBase} />
              <p className="mt-3 text-xs text-muted-foreground">
                Live: edit the fields and scan the code with your phone.
              </p>
            </div>
          </div>
        </section>

        {/* Compatibility strip */}
        <section className="border-b bg-subtle">
          <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x px-6 text-[13px] md:grid-cols-4">
            {[
              [SmartphoneIcon, "iPhone Camera"],
              [SmartphoneIcon, "Android Camera"],
              [CheckIcon, "Google Lens"],
              [WifiOffIcon, "Works offline"],
            ].map(([Icon, item]) => {
              const I = Icon as typeof CheckIcon
              return (
                <div
                  key={item as string}
                  className="flex items-center gap-2 py-3.5 pl-4 first:pl-0"
                >
                  <I className="size-4 text-muted-foreground" />
                  <span className="text-ink-2">{item as string}</span>
                </div>
              )
            })}
          </div>
        </section>

        {/* Modes: asymmetric split */}
        <section id="modes" className="scroll-mt-14 border-b">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <Eyebrow>QR modes</Eyebrow>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
                Two modes. Both end on the native contact sheet.
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-2">
                Set a company default, then override it for individual employees
                from their profile.
              </p>
            </div>
            <div className="divide-y rounded-lg border">
              {MODES.map((mode) => (
                <div
                  key={mode.title}
                  className="grid gap-6 p-6 sm:grid-cols-[1fr_1fr] sm:p-8"
                >
                  <div>
                    <Badge
                      variant={mode.tag === "Default" ? "brand" : "neutral"}
                    >
                      {mode.tag}
                    </Badge>
                    <h3 className="mt-3 text-lg font-semibold tracking-[-0.02em]">
                      {mode.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-2">
                      {mode.body}
                    </p>
                  </div>
                  <ul className="space-y-2.5 self-center text-[13px]">
                    {mode.points.map((p) => (
                      <li key={p} className="flex gap-2">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Product bento: real UI fragments */}
        <section id="product" className="scroll-mt-14 border-b bg-subtle">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <Eyebrow>Product</Eyebrow>
                <h2 className="mt-3 max-w-lg text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
                  The employee portal around the code
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-ink-2">
                Departments, a searchable directory, printing, analytics and an
                audit trail, all scoped to your company.
              </p>
            </div>

            <div className="mt-10 grid overflow-hidden rounded-lg border bg-background lg:grid-cols-6 lg:divide-x">
              {/* Directory */}
              <div className="border-b lg:col-span-4">
                <div className="flex items-center justify-between px-5 pt-5">
                  <div>
                    <h3 className="text-sm font-semibold">
                      Employee directory
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Search, filter, import CSV with row-level validation.
                    </p>
                  </div>
                  <span className="hidden h-7 w-44 items-center rounded-md border px-2 text-xs text-muted-foreground sm:flex">
                    Search people…
                  </span>
                </div>
                <div className="mt-4 overflow-x-auto border-t">
                  <table className="w-full text-[13px]">
                    <thead className="bg-subtle text-left text-2xs tracking-[0.06em] text-muted-foreground uppercase">
                      <tr className="border-b">
                        <th className="px-5 py-2 font-medium">Code</th>
                        <th className="px-3 py-2 font-medium">Name</th>
                        <th className="px-3 py-2 font-medium">Department</th>
                        <th className="px-5 py-2 text-right font-medium">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {DIRECTORY.map(([code, name, dept, status]) => (
                        <tr key={code}>
                          <td className="px-5 py-2 font-mono text-xs text-muted-foreground tabular-nums">
                            {code}
                          </td>
                          <td className="px-3 py-2 font-medium whitespace-nowrap">
                            {name}
                          </td>
                          <td className="px-3 py-2 text-ink-2">{dept}</td>
                          <td className="px-5 py-2 text-right">
                            <Badge
                              variant={
                                status === "Active" ? "success" : "neutral"
                              }
                            >
                              {status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Analytics */}
              <div className="flex flex-col border-b p-5 lg:col-span-2">
                <h3 className="text-sm font-semibold">Scan analytics</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Scans and saves over 30 days.
                </p>
                <div className="mt-5 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-semibold tabular-nums">
                    1,284
                  </span>
                  <Badge variant="success" className="font-mono">
                    +18.2%
                  </Badge>
                </div>
                <svg
                  viewBox="0 0 130 48"
                  className="mt-auto h-20 w-full pt-4"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  {[12, 24, 36].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      x2="130"
                      y1={y}
                      y2={y}
                      stroke="var(--border)"
                      strokeDasharray="2 2"
                      strokeWidth="0.5"
                    />
                  ))}
                  <polyline
                    fill="none"
                    stroke="var(--chart-1)"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                    points={SPARK.map(
                      (v, i) => `${i * 10},${46 - (v / 22) * 40}`
                    ).join(" ")}
                  />
                </svg>
              </div>

              {/* Badges */}
              <div className="border-b p-5 lg:col-span-2 lg:border-b-0">
                <h3 className="text-sm font-semibold">Print center</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  1024 px PNG, SVG, .vcf, A4 badge sheets, ZIP by department.
                </p>
                <ul className="mt-4 divide-y rounded-md border font-mono text-xs">
                  {[
                    ["Engineering_EMP-0003_Ananya_Iyer.png", "41 KB"],
                    ["Engineering_EMP-0004_Dev_Rao.png", "39 KB"],
                    ["Sales_EMP-0005_Rohan_Mehta.png", "40 KB"],
                  ].map(([f, s]) => (
                    <li
                      key={f}
                      className="flex justify-between gap-3 px-3 py-1.5"
                    >
                      <span className="truncate">{f}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {s}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Roles */}
              <div className="border-b p-5 lg:col-span-2 lg:border-b-0">
                <h3 className="text-sm font-semibold">Roles</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Checked on every server action and API route.
                </p>
                <table className="mt-4 w-full text-xs">
                  <thead className="text-muted-foreground">
                    <tr>
                      <th className="pb-2 text-left font-medium" />
                      <th className="pb-2 font-medium">Admin</th>
                      <th className="pb-2 font-medium">HR</th>
                      <th className="pb-2 font-medium">Viewer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y border-t">
                    {[
                      ["View directory", true, true, true],
                      ["Edit employees", true, true, false],
                      ["Export CSV", true, true, false],
                      ["Team and settings", true, false, false],
                    ].map(([label, ...cells]) => (
                      <tr key={label as string}>
                        <td className="py-1.5 text-ink-2">{label as string}</td>
                        {cells.map((c, i) => (
                          <td key={i} className="py-1.5">
                            <PlanCell value={c as boolean} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Audit */}
              <div className="p-5 lg:col-span-2">
                <h3 className="text-sm font-semibold">Audit trail</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Who changed what, and when.
                </p>
                <ol className="mt-4 space-y-2.5">
                  {AUDIT.map(([time, who, action, target]) => (
                    <li
                      key={time}
                      className="grid grid-cols-[2.75rem_1fr] gap-2 text-xs"
                    >
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {time}
                      </span>
                      <span className="min-w-0">
                        <span className="font-mono text-foreground">
                          {action}
                        </span>
                        <span className="block truncate text-muted-foreground">
                          {who} · {target}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* How it works + payload */}
        <section id="how" className="scroll-mt-14 border-b">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <Eyebrow>How it works</Eyebrow>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
                From sign-up to printed badge in an afternoon
              </h2>
              <ol className="mt-10 divide-y border-y">
                {[
                  [
                    "Set up your workspace",
                    "Company name, logo, brand colour and office address.",
                  ],
                  [
                    "Add your people",
                    "One at a time or by CSV. Each person gets a code, a card URL and a QR code immediately.",
                  ],
                  [
                    "Print and share",
                    "PNG, SVG or .vcf downloads, A4 badge sheets, or a whole department as a ZIP.",
                  ],
                ].map(([title, body], i) => (
                  <li key={title} className="grid grid-cols-[2.5rem_1fr] py-5">
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      0{i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-ink-2">
                        {body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="min-w-0">
              <div className="overflow-hidden rounded-lg border">
                <div className="flex items-center justify-between border-b bg-subtle px-4 py-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    meera-kapoor.vcf
                  </span>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {new TextEncoder().encode(vcard).length} bytes
                  </span>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed">
                  {vcardLines.map((line, i) => {
                    const idx = line.indexOf(":")
                    return (
                      <div key={i} className="flex gap-4">
                        <span className="w-5 shrink-0 text-right text-muted-foreground/60 tabular-nums select-none">
                          {i + 1}
                        </span>
                        <span>
                          <span className="text-brand">
                            {line.slice(0, idx)}
                          </span>
                          <span className="text-muted-foreground">:</span>
                          {line.slice(idx + 1)}
                          <span className="text-muted-foreground/50 select-none">
                            {" "}
                            ␍␊
                          </span>
                        </span>
                      </div>
                    )
                  })}
                </pre>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                The exact payload inside an Instant vCard QR, produced by the
                same builder your workspace uses.
              </p>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-14 border-b">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="max-w-xl">
              <Eyebrow>Pricing</Eyebrow>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
                Start free. Upgrade when the team grows.
              </h2>
              <p className="mt-3 text-sm text-ink-2">
                Prices in INR, excluding GST. Every plan includes both QR modes.
              </p>
            </div>
            <div className="mt-10 overflow-x-auto">
              <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left">
                <thead>
                  <tr>
                    <th className="w-[34%] border-b p-4 align-bottom">
                      <span className="sr-only">Feature</span>
                    </th>
                    {PLANS.map((plan) => {
                      const rec = "recommended" in plan && plan.recommended
                      return (
                        <th
                          key={plan.name}
                          className={
                            rec
                              ? "rounded-t-lg border-x-2 border-t-2 border-b border-x-brand border-t-brand border-b-border bg-brand-subtle/40 p-4 align-top font-normal"
                              : "border-b p-4 align-top font-normal"
                          }
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">
                              {plan.name}
                            </span>
                            {rec ? (
                              <Badge variant="brand">Recommended</Badge>
                            ) : null}
                          </div>
                          <p className="mt-3">
                            <span className="font-mono text-2xl font-semibold tracking-[-0.02em] tabular-nums">
                              {plan.price}
                            </span>{" "}
                            <span className="text-xs text-muted-foreground">
                              {plan.unit}
                            </span>
                          </p>
                          <Button
                            asChild
                            size="sm"
                            variant={rec ? "default" : "outline"}
                            className="mt-4 w-full"
                          >
                            {plan.name === "Enterprise" ? (
                              <a
                                href={`mailto:sales@digitalfueled.com?subject=${encodeURIComponent(`${BRAND.name} Enterprise`)}`}
                              >
                                {plan.cta}
                              </a>
                            ) : (
                              <Link href={primaryHref}>{plan.cta}</Link>
                            )}
                          </Button>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {PLAN_ROWS.map(([label, ...cells], r) => {
                    const last = r === PLAN_ROWS.length - 1
                    return (
                      <tr key={label}>
                        <th
                          scope="row"
                          className="border-b px-4 py-2.5 text-[13px] font-normal text-ink-2"
                        >
                          {label}
                        </th>
                        {cells.map((c, i) => (
                          <td
                            key={i}
                            className={
                              i === 1
                                ? `border-x-2 border-x-brand bg-brand-subtle/40 px-4 py-2.5 text-center ${last ? "rounded-b-lg border-b-2 border-b-brand" : "border-b"}`
                                : "border-b px-4 py-2.5 text-center"
                            }
                          >
                            <PlanCell value={c} />
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section>
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 py-14 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-semibold tracking-[-0.025em]">
                Print your first badge today.
              </h2>
              <p className="mt-1 text-sm text-ink-2">
                The Starter plan is free and needs no card.
              </p>
            </div>
            <Button asChild size="lg" className="h-10 px-4">
              <Link href={primaryHref}>
                {signedIn ? "Open dashboard" : "Create workspace"}
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t bg-subtle">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo variant="mark" />
            <span>
              © {new Date().getFullYear()} {BRAND.name} · {BRAND.tagline}
            </span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/sign-in" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/sign-up" className="hover:text-foreground">
              Create account
            </Link>
            <span className="font-mono">vCard 3.0 · ISO/IEC 18004</span>
          </nav>
        </div>
      </footer>
    </div>
  )
}

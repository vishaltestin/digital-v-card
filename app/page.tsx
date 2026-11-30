import Link from "next/link"
import {
  ArrowRightIcon,
  AtSignIcon,
  BarChart3Icon,
  CheckIcon,
  ContactIcon,
  DownloadIcon,
  GlobeIcon,
  IdCardIcon,
  ImageIcon,
  MapPinIcon,
  MessageCircleIcon,
  NfcIcon,
  QrCodeIcon,
  ScanLineIcon,
  Share2Icon,
  SmartphoneIcon,
  UserCogIcon,
} from "lucide-react"

import { auth } from "@/auth"
import { BRAND, BrandMark } from "@/components/brand"
import {
  ActionsFragment,
  DashboardMock,
  DomainFragment,
  FloatingSaved,
  FloatingScans,
  IsometricMock,
  NfcFragment,
  ProfileFragment,
  QrFragment,
} from "@/components/marketing/landing-mocks"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { renderQrSvg } from "@/lib/qr/render"
import { cn } from "@/lib/utils"
import { buildVCard } from "@/lib/vcard"

/** Deep brand blue for the hero, CTA band and footer. */
const DEEP = "bg-[#061f57]"
const DEEPER = "bg-[#04163f]"

const demoContact = {
  firstName: "Ananya",
  lastName: "Iyer",
  organization: "Digital Fueled",
  department: "Engineering",
  title: "Engineering Manager",
  mobilePhone: "+919820011223",
  workEmail: "ananya.iyer@digitalfueled.demo",
  website: "https://digitalfueled.demo",
}

const NAV = [
  ["#features", "Features"],
  ["#how", "How it works"],
  ["#included", "What's included"],
] as const

const INTRO = [
  {
    icon: NfcIcon,
    title: "Tap to share",
    body: "Hold an NFC card to any modern phone and the employee's card opens. No app on either side.",
  },
  {
    icon: ScanLineIcon,
    title: "Scan to save",
    body: "The QR on every badge opens the phone's own Add Contact sheet with every field filled in.",
  },
  {
    icon: BarChart3Icon,
    title: "See what works",
    body: "Views, saves, channels and peak hours per person and department, exportable to CSV.",
  },
]

const STEPS = [
  {
    title: "Add your team",
    body: "Import a CSV or add people one by one with photo, title and socials.",
  },
  {
    title: "Set the card template",
    body: "Pick which fields show, add your logo and connect your own domain.",
  },
  {
    title: "Share by QR, NFC or link",
    body: "Print badges, write NFC tags from the dashboard or send the link.",
  },
  {
    title: "Track every scan",
    body: "Watch views and saves by channel, device and department.",
  },
]

const INCLUDED = [
  [
    IdCardIcon,
    "Professional digital business card",
    "A clean mobile card page for every employee.",
  ],
  [
    UserCogIcon,
    "Custom profile & business details",
    "Title, department, bio, office and website.",
  ],
  [
    ImageIcon,
    "Profile photo & company logo",
    "Upload a headshot; your logo heads every card.",
  ],
  [
    AtSignIcon,
    "Contact details & social links",
    "Phone, email, LinkedIn, X, Instagram, Facebook, YouTube.",
  ],
  [
    MessageCircleIcon,
    "WhatsApp & direct call buttons",
    "One tap to call or start a WhatsApp chat.",
  ],
  [
    MapPinIcon,
    "Google Maps location",
    "The office on a map with a Directions link.",
  ],
  [
    DownloadIcon,
    "Save contact (vCard)",
    "A .vcf the phone imports straight into Contacts.",
  ],
  [
    Share2Icon,
    "Share digital card link",
    "Copy, WhatsApp, email, LinkedIn, X or the share sheet.",
  ],
  [
    SmartphoneIcon,
    "Mobile-friendly design",
    "Built for the phone in someone's hand first.",
  ],
  [
    QrCodeIcon,
    "QR code integration",
    "Instant vCard or trackable QR, plus print-ready badges.",
  ],
  [
    GlobeIcon,
    "Custom domain",
    "Serve cards from cards.yourcompany.com, DNS verified.",
  ],
  [
    BarChart3Icon,
    "Advanced analytics",
    "Trends, channels, devices, peak hours and CSV export.",
  ],
  [
    NfcIcon,
    "NFC card integration",
    "Write each card's link to an NFC tag in one click.",
  ],
] as const

/** Catmull-Rom → cubic Bézier through the given points. */
function smoothPath(points: Array<[number, number]>) {
  let d = `M${points[0][0]} ${points[0][1]}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0]} ${p2[1]}`
  }
  return d
}

/** Step markers on the curve (viewBox 1000 × 220). */
const STEP_Y = [168, 122, 48, 96]
const CURVE = smoothPath([
  [0, 196],
  ...STEP_Y.map((y, i): [number, number] => [125 + i * 250, y]),
  [1000, 64],
])

function Eyebrow({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <p
      className={cn(
        "mx-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium tracking-[0.06em] text-ink-2 uppercase",
        className
      )}
    >
      {children}
    </p>
  )
}

function EmailCta({
  signedIn,
  tone = "dark",
  id,
}: {
  signedIn: boolean
  tone?: "dark"
  id: string
}) {
  if (signedIn) {
    return (
      <Button
        asChild
        size="lg"
        className="h-11 bg-white px-5 text-[#061f57] hover:bg-white/90"
      >
        <Link href="/dashboard">
          Open your dashboard
          <ArrowRightIcon data-icon="inline-end" />
        </Link>
      </Button>
    )
  }
  return (
    <form
      action="/sign-up"
      method="get"
      className={cn(
        "flex w-full max-w-md items-center gap-1.5 rounded-lg p-1.5",
        tone === "dark" &&
          "bg-white/10 ring-1 ring-white/20 focus-within:ring-white/50"
      )}
    >
      <label htmlFor={id} className="sr-only">
        Work email
      </label>
      <input
        id={id}
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="Your work email"
        className="h-9 min-w-0 flex-1 bg-transparent px-2.5 text-[14px] text-white outline-none placeholder:text-white/55"
      />
      <Button
        type="submit"
        className="h-9 shrink-0 bg-white px-4 font-semibold text-[#061f57] hover:bg-white/90 focus-visible:ring-white/60"
      >
        Get started
      </Button>
    </form>
  )
}

export default async function LandingPage() {
  const session = await auth()
  const signedIn = Boolean(session?.user)
  const vcard = buildVCard(demoContact)
  const qrDark = renderQrSvg(vcard, { size: 240, fgColor: "#0F172A" })
  const qrBrand = renderQrSvg(vcard, { size: 240, fgColor: "#00339C" })

  return (
    <div className="min-h-svh bg-background">
      {/* ─── Hero ─────────────────────────────────────────────────────── */}
      <div className={cn(DEEP, "relative text-white")}>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.045)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent_85%)] [background-size:72px_72px]"
        />
        <header className="relative">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
            <div className="flex items-center gap-8">
              <Link
                href="/"
                aria-label={`${BRAND.name} home`}
                className="flex items-center gap-2 rounded-md focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
              >
                <span className="grid size-7 place-items-center rounded-md bg-white p-0.5">
                  <BrandMark className="size-full" />
                </span>
                <span className="text-[15px] font-bold tracking-[-0.03em]">
                  Digital Fueled
                </span>
              </Link>
              <nav
                aria-label="Main"
                className="hidden items-center gap-1 text-[13px] md:flex"
              >
                {NAV.map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    className="rounded-md px-3 py-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    {label}
                  </a>
                ))}
              </nav>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="hidden text-white sm:contents [&_button]:text-white/80 [&_button:hover]:bg-white/10 [&_button:hover]:text-white">
                <ThemeToggle />
              </span>
              {signedIn ? (
                <Button
                  asChild
                  size="sm"
                  className="bg-white text-[#061f57] hover:bg-white/90"
                >
                  <Link href="/dashboard">Open dashboard</Link>
                </Button>
              ) : (
                <>
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="text-white hover:bg-white/10 hover:text-white"
                  >
                    <Link href="/sign-in">Sign in</Link>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    className="bg-white text-[#061f57] hover:bg-white/90"
                  >
                    <Link href="/sign-up">Get started</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </header>

        <section className="relative mx-auto flow-root max-w-6xl px-6 pt-14 text-center sm:pt-20">
          <p className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium tracking-[0.06em] text-white/85 uppercase ring-1 ring-white/15">
            <NfcIcon className="size-3.5" />
            Digital business cards for teams
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl font-serif text-[2.25rem] leading-[1.08] font-semibold tracking-[-0.02em] text-balance sm:text-[3.4rem]">
            Every employee&apos;s card, one tap from saved.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[16px] leading-relaxed text-white/75">
            {BRAND.name} gives your whole team digital business cards that share
            by NFC, QR or link and land straight in the phone&apos;s contacts.
          </p>
          <div className="mt-8 flex justify-center">
            <EmailCta signedIn={signedIn} id="hero-email" />
          </div>
          <p className="mt-6 text-[13px] text-white/60">
            Works with{" "}
            <span className="font-medium text-white/90">
              iPhone Camera · Android Camera · Google Lens · NFC tags
            </span>
          </p>

          {/* Product screen overlapping the section edge */}
          <div className="relative mx-auto mt-12 max-w-5xl">
            <div className="relative z-10 -mb-28 sm:-mb-40">
              <DashboardMock qrSvg={qrDark} />
            </div>
            <FloatingScans className="absolute top-20 -left-6 z-20 hidden lg:block xl:-left-14" />
            <FloatingSaved className="absolute -top-6 -right-4 z-20 hidden lg:block xl:-right-12" />
          </div>
        </section>
      </div>

      <main>
        {/* ─── Introducing ──────────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl px-6 pt-44 pb-20 text-center sm:pt-60 sm:pb-24">
          <p className="text-[13px] text-muted-foreground">
            Introducing {BRAND.name} cards
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl font-serif text-[2rem] leading-tight font-semibold tracking-[-0.015em] text-balance sm:text-[2.5rem]">
            A business card that lives in their phone, not a drawer
          </h2>
          <div className="mx-auto mt-14 grid max-w-4xl gap-10 text-left sm:grid-cols-3">
            {INTRO.map(({ icon: Icon, title, body }) => (
              <div key={title}>
                <Icon className="size-6 text-primary" strokeWidth={1.6} />
                <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.01em]">
                  {title}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── Features bento ───────────────────────────────────────────── */}
        <section
          id="features"
          className="mx-auto max-w-6xl scroll-mt-8 px-6 pb-24 text-center"
        >
          <Eyebrow>Features</Eyebrow>
          <h2 className="mx-auto mt-4 max-w-2xl font-serif text-[2rem] leading-tight font-semibold tracking-[-0.015em] text-balance sm:text-[2.5rem]">
            Built for how people really swap contacts
          </h2>

          <div className="mt-12 grid gap-4 text-left md:grid-cols-6">
            <BentoCard
              className="md:col-span-3"
              title="Your profile, photo and logo"
              body="Every card carries the employee's photo, title, socials and your company logo."
            >
              <ProfileFragment />
            </BentoCard>
            <BentoCard
              className="md:col-span-3"
              title="Call, WhatsApp, save"
              body="One tap to call, chat on WhatsApp, email or save the contact as a vCard."
            >
              <ActionsFragment />
            </BentoCard>
            <BentoCard
              className="md:col-span-2"
              title="A QR on every badge"
              body="Instant vCard codes work offline. Print A4 badge sheets by department."
            >
              <QrFragment qrSvg={qrBrand} />
            </BentoCard>
            <BentoCard
              className="md:col-span-2"
              title="Tap an NFC card"
              body="Write the card link to any NFC tag right from the employee page."
            >
              <NfcFragment />
            </BentoCard>
            <BentoCard
              className="md:col-span-2"
              title="On your own domain"
              body="Connect cards.yourcompany.com with a CNAME and a TXT check."
            >
              <DomainFragment />
            </BentoCard>
          </div>
        </section>

        {/* ─── How it works ─────────────────────────────────────────────── */}
        <section
          id="how"
          className="scroll-mt-8 border-t bg-subtle py-24 text-center"
        >
          <div className="mx-auto max-w-6xl px-6">
            <Eyebrow className="bg-background">Process</Eyebrow>
            <h2 className="mt-4 font-serif text-[2rem] leading-tight font-semibold tracking-[-0.015em] sm:text-[2.5rem]">
              How it works
            </h2>

            {/* Desktop: steps along a curve */}
            <div className="relative mt-14 hidden text-left md:block">
              <svg
                viewBox="0 0 1000 220"
                preserveAspectRatio="none"
                className="absolute inset-x-0 top-0 h-[220px] w-full text-brand-border"
                aria-hidden
              >
                <path
                  d={CURVE}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeDasharray="5 6"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <ol className="relative grid grid-cols-4">
                {STEPS.map((step, i) => (
                  <li
                    key={step.title}
                    className="relative px-5"
                    style={{ paddingTop: STEP_Y[i] + 30 }}
                  >
                    <span
                      className="absolute left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-brand-border bg-background font-mono text-[13px] font-semibold text-primary"
                      style={{ top: STEP_Y[i] }}
                    >
                      {i + 1}
                    </span>
                    <h3 className="text-center text-[15px] font-semibold">
                      {step.title}
                    </h3>
                    <p className="mx-auto mt-1.5 max-w-[15rem] text-center text-[13px] leading-relaxed text-ink-2">
                      {step.body}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Mobile: vertical timeline */}
            <ol className="mt-12 grid gap-0 text-left md:hidden">
              {STEPS.map((step, i) => (
                <li key={step.title} className="relative flex gap-4 pb-8">
                  {i < STEPS.length - 1 ? (
                    <span
                      aria-hidden
                      className="absolute top-9 bottom-0 left-[17px] border-l border-dashed border-brand-border"
                    />
                  ) : null}
                  <span className="grid size-9 shrink-0 place-items-center rounded-full border border-brand-border bg-background font-mono text-[13px] font-semibold text-primary">
                    {i + 1}
                  </span>
                  <div className="pt-1.5">
                    <h3 className="text-[15px] font-semibold">{step.title}</h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ─── Statement + stats ────────────────────────────────────────── */}
        <section className="mx-auto max-w-4xl px-6 py-24 text-center">
          <span
            aria-hidden
            className="font-serif text-6xl leading-none text-primary"
          >
            &ldquo;
          </span>
          <blockquote className="mt-2 font-serif text-[1.65rem] leading-snug font-medium tracking-[-0.01em] text-balance text-foreground sm:text-[2rem]">
            A business card has one job: end up in the other person&apos;s
            phone. We built every screen around that single tap.
          </blockquote>
          <div className="mt-8 flex items-center justify-center gap-3">
            <span className="grid size-10 place-items-center rounded-full border bg-background p-1.5">
              <BrandMark className="size-full" />
            </span>
            <div className="text-left">
              <p className="text-[14px] font-semibold">{BRAND.name}</p>
              <p className="text-[13px] text-muted-foreground">
                Product principle
              </p>
            </div>
          </div>
        </section>

        <section className="border-y bg-subtle">
          <dl className="mx-auto grid max-w-5xl divide-y px-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              ["1 tap", "to save a contact from an NFC card"],
              ["0 apps", "for the person receiving the card"],
              ["3 ways", "to share: NFC, QR code and link"],
            ].map(([value, label]) => (
              <div key={value} className="px-6 py-12 text-center">
                <dt className="sr-only">{label}</dt>
                <dd className="font-serif text-[3rem] leading-none font-semibold tracking-[-0.02em]">
                  {value}
                </dd>
                <dd className="mt-3 text-[14px] text-ink-2">{label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ─── Everything included ──────────────────────────────────────── */}
        <section
          id="included"
          className="mx-auto max-w-6xl scroll-mt-8 px-6 py-24"
        >
          <div className="text-center">
            <Eyebrow>What&apos;s included</Eyebrow>
            <h2 className="mx-auto mt-4 max-w-2xl font-serif text-[2rem] leading-tight font-semibold tracking-[-0.015em] text-balance sm:text-[2.5rem]">
              Everything a digital card needs, built in
            </h2>
          </div>
          <ul className="mt-12 grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {INCLUDED.map(([Icon, title, body]) => (
              <li key={title} className="flex gap-3.5 bg-background p-5">
                <Icon
                  className="mt-0.5 size-[18px] shrink-0 text-primary"
                  strokeWidth={1.75}
                />
                <div>
                  <h3 className="text-[14px] font-semibold">{title}</h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                    {body}
                  </p>
                </div>
              </li>
            ))}
            <li className="flex items-center gap-3.5 bg-background p-5 sm:col-span-2 lg:col-span-2">
              <ContactIcon
                className="size-[18px] shrink-0 text-muted-foreground"
                strokeWidth={1.75}
              />
              <p className="text-[13px] leading-relaxed text-ink-2">
                Plus the employee directory, departments, roles for Admin, HR
                and Viewer, CSV import and export, and a full audit log.
              </p>
            </li>
          </ul>
        </section>

        {/* ─── CTA band ─────────────────────────────────────────────────── */}
        <section className={cn(DEEP, "relative overflow-hidden text-white")}>
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 lg:grid-cols-[1fr_1fr] lg:py-24">
            <div className="relative z-10">
              <h2 className="font-serif text-[2.25rem] leading-tight font-semibold tracking-[-0.015em] sm:text-[2.75rem]">
                See {BRAND.name} in action
              </h2>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
                Create a workspace, add a few people and scan your first card in
                the time it takes to order business cards.
              </p>
              <div className="mt-8">
                <EmailCta signedIn={signedIn} id="cta-email" />
              </div>
              <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-white/75">
                {["No app to install", "Works on iPhone and Android"].map(
                  (t) => (
                    <li key={t} className="flex items-center gap-1.5">
                      <CheckIcon className="size-3.5 text-white" />
                      {t}
                    </li>
                  )
                )}
              </ul>
            </div>
            <div className="relative hidden h-[22rem] lg:block">
              <div className="absolute top-40 left-10">
                <IsometricMock qrSvg={qrBrand} />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ─── Footer ─────────────────────────────────────────────────────── */}
      <footer className={cn(DEEPER, "text-white")}>
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <Link
              href="/"
              className="flex w-fit items-center gap-2 rounded-md focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
            >
              <span className="grid size-7 place-items-center rounded-md bg-white p-0.5">
                <BrandMark className="size-full" />
              </span>
              <span className="text-[15px] font-bold tracking-[-0.03em]">
                Digital Fueled
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-white/60">
              {BRAND.tagline}. Digital business cards, contact QR codes and NFC
              for growing teams.
            </p>
          </div>
          <FooterCol
            title="Product"
            links={[
              ["#features", "Features"],
              ["#how", "How it works"],
              ["#included", "What's included"],
            ]}
          />
          <FooterCol
            title="Account"
            links={[
              ["/sign-in", "Sign in"],
              ["/sign-up", "Create account"],
              ["/forgot-password", "Reset password"],
            ]}
          />
          <div>
            <p className="text-[11px] font-medium tracking-[0.08em] text-white/45 uppercase">
              Standards
            </p>
            <ul className="mt-4 grid gap-2.5 font-mono text-[12px] text-white/70">
              <li>vCard 3.0 · RFC 2426</li>
              <li>QR · ISO/IEC 18004</li>
              <li>NFC · NDEF URI</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-5 text-[12px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
            <span>
              © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
            </span>
            <span>
              Sessions are rate limited and every change is audit logged.
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}

function BentoCard({
  title,
  body,
  className,
  children,
}: {
  title: string
  body: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-brand-border/60 bg-brand-subtle/60 dark:border-border dark:bg-card",
        className
      )}
    >
      <div className="flex min-h-56 flex-1 items-center justify-center px-6 pt-8 pb-4">
        {children}
      </div>
      <div className="px-6 pt-2 pb-6">
        <h3 className="text-[17px] font-semibold tracking-[-0.01em]">
          {title}
        </h3>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{body}</p>
      </div>
    </article>
  )
}

function FooterCol({
  title,
  links,
}: {
  title: string
  links: Array<[string, string]>
}) {
  return (
    <div>
      <p className="text-[11px] font-medium tracking-[0.08em] text-white/45 uppercase">
        {title}
      </p>
      <ul className="mt-4 grid gap-2.5 text-[13px]">
        {links.map(([href, label]) => (
          <li key={href}>
            {href.startsWith("#") ? (
              <a href={href} className="text-white/75 hover:text-white">
                {label}
              </a>
            ) : (
              <Link href={href} className="text-white/75 hover:text-white">
                {label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

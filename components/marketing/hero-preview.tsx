"use client"

import { useMemo, useState } from "react"
import { CheckIcon, CopyIcon, DownloadIcon } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { analyzeScannability, renderQrSvg } from "@/lib/qr/render"
import { cn } from "@/lib/utils"
import { buildVCard, vcardFilename } from "@/lib/vcard"

type Mode = "vcard" | "dynamic"

const INK = ["#0F172A", "#00339C", "#01004C", "#14532D"] as const

/**
 * A working miniature of the QR studio: edit the fields and the same vCard
 * builder + QR renderer the workspace uses regenerates the code on every
 * keystroke. Scanning the result opens the native Add Contact sheet.
 */
export function HeroPreview({ cardBase }: { cardBase: string }) {
  const [firstName, setFirstName] = useState("Meera")
  const [lastName, setLastName] = useState("Kapoor")
  const [title, setTitle] = useState("Staff Software Engineer")
  const [phone, setPhone] = useState("+91 98100 12345")
  const [email, setEmail] = useState("meera.kapoor@northwind.dev")
  const [mode, setMode] = useState<Mode>("vcard")
  const [fg, setFg] = useState<string>(INK[0])
  const [copied, setCopied] = useState(false)

  const vcard = useMemo(
    () =>
      buildVCard({
        firstName: firstName || "First",
        lastName: lastName || "Last",
        organization: "Northwind Labs",
        department: "Engineering",
        title,
        mobilePhone: phone,
        workEmail: email,
        website: "https://northwind.dev",
      }),
    [firstName, lastName, title, phone, email]
  )

  const slug = vcardFilename(firstName || "first", lastName || "last").replace(
    /\.vcf$/,
    ""
  )
  const payload = mode === "vcard" ? vcard : `${cardBase}/c/${slug}`
  const svg = useMemo(
    () => renderQrSvg(payload, { fgColor: fg, bgColor: "#FFFFFF", size: 240 }),
    [payload, fg]
  )
  const report = useMemo(
    () => analyzeScannability(payload, { fgColor: fg, bgColor: "#FFFFFF" }),
    [payload, fg]
  )

  function downloadSvg() {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }))
    const a = document.createElement("a")
    a.href = url
    a.download = `${slug}-qr.svg`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function copyPayload() {
    try {
      await navigator.clipboard.writeText(payload)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  const fields: Array<[string, string, (v: string) => void, string]> = [
    ["First name", firstName, setFirstName, "given-name"],
    ["Last name", lastName, setLastName, "family-name"],
    ["Job title", title, setTitle, "organization-title"],
    ["Mobile", phone, setPhone, "tel"],
    ["Work email", email, setEmail, "email"],
  ]

  return (
    <div className="overflow-hidden rounded-lg border bg-card shadow-xs">
      {/* Window chrome */}
      <div className="flex h-9 items-center gap-3 border-b bg-subtle px-3">
        <div className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full border border-border-strong" />
          <span className="size-2.5 rounded-full border border-border-strong" />
          <span className="size-2.5 rounded-full border border-border-strong" />
        </div>
        <div className="flex h-6 min-w-0 flex-1 items-center rounded-md border bg-background px-2 font-mono text-[11px] text-muted-foreground">
          <span className="truncate">dashboard / qr-studio / {slug}</span>
        </div>
      </div>

      <div className="grid sm:grid-cols-[1fr_auto] sm:divide-x">
        {/* Editor */}
        <div className="grid content-start gap-3 p-4">
          <div
            role="tablist"
            aria-label="QR mode"
            className="grid grid-cols-2 rounded-md border bg-subtle p-0.5 text-xs"
          >
            {(
              [
                ["vcard", "Instant vCard"],
                ["dynamic", "Dynamic card"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                onClick={() => setMode(value)}
                className={cn(
                  "h-7 rounded-[5px] font-medium text-muted-foreground transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  mode === value &&
                    "bg-background text-brand shadow-xs ring-1 ring-border"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {fields.map(([label, value, set, autoComplete], i) => {
              const id = `hero-${autoComplete}`
              return (
                <div
                  key={label}
                  className={cn("grid gap-1", i >= 2 && "col-span-2")}
                >
                  <Label htmlFor={id} className="text-xs text-ink-2">
                    {label}
                  </Label>
                  <Input
                    id={id}
                    value={value}
                    maxLength={60}
                    autoComplete="off"
                    onChange={(e) => set(e.target.value)}
                    className="h-8 text-[13px]"
                  />
                </div>
              )
            })}
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-ink-2">Module colour</span>
            <div className="flex gap-1.5">
              {INK.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Use ${c}`}
                  aria-pressed={fg === c}
                  onClick={() => setFg(c)}
                  className={cn(
                    "size-5 rounded-full border-2 border-background ring-1 ring-border outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    fg === c && "ring-2 ring-brand"
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Output */}
        <div className="flex flex-col items-center gap-3 border-t bg-subtle/60 p-4 sm:w-56 sm:border-t-0">
          <div
            className="aspect-square w-40 rounded-md border bg-white p-1.5 [&_svg]:h-full [&_svg]:w-full"
            role="img"
            aria-label={`QR code for ${firstName} ${lastName}`}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
          <dl className="grid w-full grid-cols-3 divide-x rounded-md border bg-background text-center">
            {[
              ["Ver", String(report.version)],
              ["Bytes", String(report.payloadBytes)],
              ["Score", String(report.score)],
            ].map(([k, v]) => (
              <div key={k} className="px-1 py-1.5">
                <dt className="text-[10px] tracking-[0.06em] text-muted-foreground uppercase">
                  {k}
                </dt>
                <dd className="font-mono text-xs font-medium tabular-nums">
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <div className="grid w-full grid-cols-2 gap-2">
            <button
              type="button"
              onClick={downloadSvg}
              className="inline-flex h-7 items-center justify-center gap-1 rounded-md border bg-background text-xs font-medium hover:bg-muted"
            >
              <DownloadIcon className="size-3.5" />
              SVG
            </button>
            <button
              type="button"
              onClick={copyPayload}
              className="inline-flex h-7 items-center justify-center gap-1 rounded-md border bg-background text-xs font-medium hover:bg-muted"
            >
              {copied ? (
                <CheckIcon className="size-3.5 text-success" />
              ) : (
                <CopyIcon className="size-3.5" />
              )}
              {copied ? "Copied" : "Payload"}
            </button>
          </div>
          <p className="text-center text-[11px] leading-snug text-muted-foreground">
            {mode === "vcard"
              ? "Point a phone camera at it to open Add Contact."
              : "Encodes a short link to a hosted card page."}
          </p>
        </div>
      </div>
    </div>
  )
}

"use client"

import { useMemo, useState } from "react"
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ContactIcon,
  ExternalLinkIcon,
  FileCodeIcon,
  IdCardIcon,
  ImageIcon,
  RotateCcwIcon,
  XCircleIcon,
} from "lucide-react"

import { ColorInput } from "@/components/forms/color-input"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { qrPayload, type CardEmployee } from "@/lib/cards"
import {
  analyzeScannability,
  renderQrSvg,
  type ScanCheck,
} from "@/lib/qr/render"
import { cn } from "@/lib/utils"
import { parseQrDefaults, type QrMode } from "@/lib/validation/company"

export type StudioEmployee = CardEmployee & {
  id: string
  employeeCode: string
  isActive: boolean
  qrVersion: number
}

export type StudioCompany = {
  name: string
  website: string | null
  cardFields: unknown
  logoData: string | null
  qrDefaults: unknown
}

const STATUS_ICON: Record<ScanCheck["status"], React.ReactNode> = {
  pass: <CheckCircle2Icon className="size-4 text-success" />,
  warn: <AlertTriangleIcon className="size-4 text-warning" />,
  fail: <XCircleIcon className="size-4 text-destructive" />,
}

export function QrStudio({
  employee,
  company,
  baseUrl,
  layout = "split",
}: {
  employee: StudioEmployee
  company: StudioCompany
  baseUrl: string
  layout?: "split" | "stacked"
}) {
  const defaults = parseQrDefaults(company.qrDefaults)
  const [mode, setMode] = useState<QrMode>(defaults.mode)
  const [fgColor, setFg] = useState(defaults.fgColor)
  const [bgColor, setBg] = useState(defaults.bgColor)
  const [showLogo, setShowLogo] = useState(
    defaults.showLogo && Boolean(company.logoData)
  )

  const validColors =
    /^#[0-9a-fA-F]{6}$/.test(fgColor) && /^#[0-9a-fA-F]{6}$/.test(bgColor)
  const logo = showLogo ? company.logoData : null

  const { svg, report, payloadPreview } = useMemo(() => {
    const payload = qrPayload(employee, company, mode, baseUrl)
    const opts = {
      fgColor: validColors ? fgColor : "#111111",
      bgColor: validColors ? bgColor : "#FFFFFF",
      logoDataUrl: logo,
      size: 512,
    }
    try {
      return {
        svg: renderQrSvg(payload, opts),
        report: analyzeScannability(payload, opts),
        payloadPreview: payload,
      }
    } catch {
      return {
        svg: "",
        report: analyzeScannability(payload, opts),
        payloadPreview: payload,
      }
    }
  }, [employee, company, mode, baseUrl, fgColor, bgColor, logo, validColors])

  const query = new URLSearchParams({
    mode,
    fg: validColors ? fgColor : defaults.fgColor,
    bg: validColors ? bgColor : defaults.bgColor,
    logo: showLogo ? "1" : "0",
  })
  const qrHref = (format: "png" | "svg", size = 1024) =>
    `/api/qr/${employee.id}?${query.toString()}&format=${format}&size=${size}`
  const cardUrl = `${baseUrl}/c/${employee.cardSlug}`

  const verdictTone =
    report.verdict === "excellent" || report.verdict === "good"
      ? "text-success"
      : report.verdict === "risky"
        ? "text-warning"
        : "text-destructive"

  return (
    <div
      className={cn(
        "grid gap-6",
        layout === "split" && "lg:grid-cols-[minmax(0,300px)_1fr]"
      )}
    >
      <div className="grid content-start gap-3">
        <div
          className="relative aspect-square w-full overflow-hidden rounded-lg border [&_svg]:h-full [&_svg]:w-full"
          style={{ backgroundColor: validColors ? bgColor : "#FFFFFF" }}
          aria-label={`QR code for ${employee.firstName} ${employee.lastName}`}
          role="img"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-mono tabular-nums">
            v{report.version} · {report.modules}×{report.modules} · EC{" "}
            {report.errorCorrection}
          </span>
          <span className="font-mono tabular-nums">
            {report.payloadBytes} B
          </span>
        </div>
        {!employee.isActive && mode === "DYNAMIC" ? (
          <Alert variant="destructive">
            <XCircleIcon />
            <AlertTitle>Card disabled</AlertTitle>
            <AlertDescription>
              This employee is inactive, so the Dynamic Card page and .vcf link
              return “deactivated”.
            </AlertDescription>
          </Alert>
        ) : null}
      </div>

      <div className="grid content-start gap-5">
        <div className="grid gap-2">
          <Label>QR mode</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            value={mode}
            onValueChange={(v) => v && setMode(v as QrMode)}
            className="w-full"
          >
            <ToggleGroupItem value="VCARD" className="flex-1">
              Instant vCard
            </ToggleGroupItem>
            <ToggleGroupItem value="DYNAMIC" className="flex-1">
              Dynamic Card
            </ToggleGroupItem>
          </ToggleGroup>
          <p className="text-xs text-muted-foreground">
            {mode === "VCARD"
              ? "The whole contact is stored in the code. Phones open the native Add Contact screen, even offline."
              : "Opens a card page with a one-tap Save Contact button. Scans are tracked and edits go live without reprinting."}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor={`fg-${employee.id}`}>Foreground</Label>
            <ColorInput
              id={`fg-${employee.id}`}
              value={fgColor}
              onChange={setFg}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`bg-${employee.id}`}>Background</Label>
            <ColorInput
              id={`bg-${employee.id}`}
              value={bgColor}
              onChange={setBg}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg border px-3 py-2.5">
          <div>
            <Label htmlFor={`logo-${employee.id}`}>Company logo badge</Label>
            <p className="text-xs text-muted-foreground">
              {company.logoData
                ? "Switches to error correction level H (30% recovery)."
                : "Upload a logo in Settings to use this."}
            </p>
          </div>
          <Switch
            id={`logo-${employee.id}`}
            checked={showLogo}
            disabled={!company.logoData}
            onCheckedChange={setShowLogo}
          />
        </div>

        <div className="rounded-lg border">
          <div className="flex items-center justify-between border-b px-3 py-2.5">
            <span className="text-sm font-medium">Scannability</span>
            <span
              className={cn(
                "font-mono text-xs whitespace-nowrap tabular-nums",
                verdictTone
              )}
            >
              {report.score}/100 · {report.verdict}
            </span>
          </div>
          <div className="px-3 pt-3">
            <Progress value={report.score} className="h-1" />
          </div>
          <ul className="grid gap-2 p-3">
            {report.checks.map((check) => (
              <li key={check.id} className="flex items-start gap-2 text-sm">
                {STATUS_ICON[check.status]}
                <div className="min-w-0">
                  <span>{check.label}</span>
                  <p className="text-xs text-muted-foreground">
                    {check.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-end border-t px-3 py-2">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                setMode(defaults.mode)
                setFg(defaults.fgColor)
                setBg(defaults.bgColor)
                setShowLogo(defaults.showLogo && Boolean(company.logoData))
              }}
            >
              <RotateCcwIcon data-icon="inline-start" />
              Reset to company template
            </Button>
          </div>
        </div>

        <div className="grid gap-2">
          <Label>Download</Label>
          <div className="grid grid-cols-2 gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="justify-start"
            >
              <a href={qrHref("png", 2048)} download>
                <ImageIcon data-icon="inline-start" />
                PNG
                <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                  2048px
                </span>
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="justify-start"
            >
              <a href={qrHref("svg")} download>
                <FileCodeIcon data-icon="inline-start" />
                SVG
                <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                  vector
                </span>
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="justify-start"
            >
              <a href={`/api/employees/${employee.id}/vcard`} download>
                <ContactIcon data-icon="inline-start" />
                .vcf contact
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="justify-start"
            >
              <a
                href={`/print/badges?employee=${employee.id}&${query.toString()}`}
                target="_blank"
                rel="noreferrer"
              >
                <IdCardIcon data-icon="inline-start" />
                Print badge
              </a>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="neutral" className="font-mono">
            QR rev {employee.qrVersion}
          </Badge>
          <Tooltip>
            <TooltipTrigger asChild>
              <a
                href={cardUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-w-0 items-center gap-1 font-mono hover:text-foreground"
              >
                <span className="truncate">/c/{employee.cardSlug}</span>
                <ExternalLinkIcon className="size-3 shrink-0" />
              </a>
            </TooltipTrigger>
            <TooltipContent>Open the public Dynamic Card</TooltipContent>
          </Tooltip>
          <details className="w-full">
            <summary className="cursor-pointer select-none hover:text-foreground">
              <FileCodeIcon className="mr-1 inline size-3" />
              Show encoded payload
            </summary>
            <pre className="mt-2 max-h-48 overflow-auto rounded-md border bg-subtle p-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-foreground">
              {payloadPreview.replace(/\r\n/g, "␍␊\n")}
            </pre>
          </details>
        </div>
      </div>
    </div>
  )
}

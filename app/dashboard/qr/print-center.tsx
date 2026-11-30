"use client"

import { useState } from "react"
import { FileArchiveIcon, InfoIcon, PrinterIcon } from "lucide-react"

import { ColorInput } from "@/components/forms/color-input"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { contrastRatio } from "@/lib/qr/render"
import type { QrDefaults, QrMode } from "@/lib/validation/company"

type Dept = { id: string; name: string; code: string; active: number }

export function PrintCenter({
  departments,
  unassigned,
  total,
  defaults,
  hasLogo,
  companySlug,
}: {
  departments: Dept[]
  unassigned: number
  total: number
  defaults: QrDefaults
  hasLogo: boolean
  companySlug: string
}) {
  const [scope, setScope] = useState("all")
  const [format, setFormat] = useState<"png" | "svg">("png")
  const [mode, setMode] = useState<QrMode>(defaults.mode)
  const [fg, setFg] = useState(defaults.fgColor)
  const [bg, setBg] = useState(defaults.bgColor)
  const [logo, setLogo] = useState(defaults.showLogo && hasLogo)

  const colorsValid =
    /^#[0-9a-fA-F]{6}$/.test(fg) && /^#[0-9a-fA-F]{6}$/.test(bg)
  const ratio = colorsValid ? contrastRatio(fg, bg) : 0

  function params(extra: Record<string, string> = {}, deptOverride?: string) {
    const p = new URLSearchParams({
      mode,
      fg: colorsValid ? fg : defaults.fgColor,
      bg: colorsValid ? bg : defaults.bgColor,
      logo: logo ? "1" : "0",
      ...extra,
    })
    const dept = deptOverride ?? scope
    if (dept !== "all") p.set("department", dept)
    return p.toString()
  }

  const selectedCount =
    scope === "all"
      ? total
      : scope === "none"
        ? unassigned
        : (departments.find((d) => d.id === scope)?.active ?? 0)
  const scopeName =
    scope === "all"
      ? "All"
      : scope === "none"
        ? "Unassigned"
        : (departments.find((d) => d.id === scope)?.name ?? "")

  return (
    <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
      <section className="rounded-lg border">
        <div className="border-b px-4 py-3">
          <h2 className="text-sm font-medium">Bulk export</h2>
          <p className="text-xs text-muted-foreground">
            Includes active employees only.
          </p>
        </div>
        <div className="grid gap-5 p-4">
          <div className="grid gap-2">
            <Label htmlFor="scope">Scope</Label>
            <Select value={scope} onValueChange={setScope}>
              <SelectTrigger id="scope" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Entire company · {total}</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name} · {d.active}
                  </SelectItem>
                ))}
                {unassigned ? (
                  <SelectItem value="none">
                    Unassigned · {unassigned}
                  </SelectItem>
                ) : null}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>QR mode</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              value={mode}
              onValueChange={(v) => v && setMode(v as QrMode)}
            >
              <ToggleGroupItem value="VCARD" className="flex-1">
                Instant vCard
              </ToggleGroupItem>
              <ToggleGroupItem value="DYNAMIC" className="flex-1">
                Dynamic Card
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div className="grid gap-2">
            <Label>File format</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              value={format}
              onValueChange={(v) => v && setFormat(v as "png" | "svg")}
            >
              <ToggleGroupItem value="png" className="flex-1">
                PNG · 1024px
              </ToggleGroupItem>
              <ToggleGroupItem value="svg" className="flex-1">
                SVG · vector
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="bulk-fg">Foreground</Label>
              <ColorInput id="bulk-fg" value={fg} onChange={setFg} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bulk-bg">Background</Label>
              <ColorInput id="bulk-bg" value={bg} onChange={setBg} />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border px-3 py-2.5">
            <div>
              <Label htmlFor="bulk-logo">Logo badge</Label>
              <p className="text-xs text-muted-foreground">
                {hasLogo ? "Level H error correction" : "No logo uploaded"}
              </p>
            </div>
            <Switch
              id="bulk-logo"
              checked={logo}
              disabled={!hasLogo}
              onCheckedChange={setLogo}
            />
          </div>
          {colorsValid && ratio < 3 ? (
            <Alert variant="destructive">
              <AlertTitle>Low contrast ({ratio.toFixed(1)}:1)</AlertTitle>
              <AlertDescription>
                Phones may fail to read these codes. Aim for 4.5:1 or higher.
              </AlertDescription>
            </Alert>
          ) : null}
          <div className="grid gap-2 border-t pt-4">
            {selectedCount > 0 ? (
              <Button asChild>
                <a href={`/api/qr/bulk?${params({ format })}`} download>
                  <FileArchiveIcon data-icon="inline-start" />
                  Download ZIP · {selectedCount} {format.toUpperCase()}
                </a>
              </Button>
            ) : (
              <Button disabled>
                <FileArchiveIcon data-icon="inline-start" />
                No active employees in scope
              </Button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="outline" size="sm">
                <a
                  href={`/print/badges?${params({ layout: "badge" })}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <PrinterIcon data-icon="inline-start" />
                  ID badges
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a
                  href={`/print/badges?${params({ layout: "card" })}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <PrinterIcon data-icon="inline-start" />
                  Business cards
                </a>
              </Button>
            </div>
            <p className="font-mono text-[11px] break-all text-muted-foreground">
              {companySlug}_{scopeName.replace(/[^A-Za-z0-9-]+/g, "-")}_qr-
              {mode.toLowerCase()}_{format}.zip
            </p>
          </div>
        </div>
      </section>

      <div className="grid content-start gap-6">
        <Alert>
          <InfoIcon />
          <AlertTitle>File naming</AlertTitle>
          <AlertDescription>
            Files are named{" "}
            <code className="font-mono">
              Department_EmployeeCode_Name.{format}
            </code>
            , for example{" "}
            <code className="font-mono">
              Engineering_EMP-0007_Meera-Kapoor.{format}
            </code>
            .
          </AlertDescription>
        </Alert>
        <section className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-xs">Department</TableHead>
                <TableHead className="text-xs">Code</TableHead>
                <TableHead className="text-right text-xs">Active</TableHead>
                <TableHead className="text-right text-xs">Export</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell className="font-mono text-xs">{d.code}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {d.active}
                  </TableCell>
                  <TableCell className="text-right">
                    {d.active ? (
                      <div className="flex justify-end gap-1">
                        <Button asChild size="xs" variant="ghost">
                          <a
                            href={`/api/qr/bulk?${params({ format: "png" }, d.id)}`}
                            download
                          >
                            PNG
                          </a>
                        </Button>
                        <Button asChild size="xs" variant="ghost">
                          <a
                            href={`/api/qr/bulk?${params({ format: "svg" }, d.id)}`}
                            download
                          >
                            SVG
                          </a>
                        </Button>
                        <Button asChild size="xs" variant="ghost">
                          <a
                            href={`/print/badges?${params({ layout: "badge" }, d.id)}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Print
                          </a>
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        No active employees
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {departments.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="h-24 text-center text-sm text-muted-foreground"
                  >
                    No departments yet.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </section>
      </div>
    </div>
  )
}

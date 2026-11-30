"use client"

import { useRef, useState, useTransition } from "react"
import {
  CheckCircle2Icon,
  DownloadIcon,
  FileUpIcon,
  Loader2Icon,
  XCircleIcon,
} from "lucide-react"
import { toast } from "sonner"

import { importEmployeesAction } from "@/app/dashboard/employees/actions"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { parseCsvObjects } from "@/lib/csv"
import {
  CSV_COLUMNS,
  missingCsvColumns,
  validateCsvRecords,
  type CsvRowResult,
} from "@/lib/validation/people"

type Preview = {
  fileName: string
  csv: string
  results: CsvRowResult[]
  missing: string[]
  unknown: string[]
}

export function ImportDialog({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImported: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [summary, setSummary] = useState<null | {
    created: number
    updated: number
    skipped: Array<{ line: number; reason: string }>
  }>(null)
  const [pending, startTransition] = useTransition()

  async function onFile(file: File | undefined) {
    if (!file) return
    setSummary(null)
    if (file.size > 2_000_000) {
      toast.error("CSV files must be under 2 MB")
      return
    }
    const csv = await file.text()
    const { headers, records } = parseCsvObjects(csv)
    setPreview({
      fileName: file.name,
      csv,
      results: validateCsvRecords(records),
      missing: missingCsvColumns(headers),
      unknown: headers.filter(
        (h) =>
          h &&
          !(CSV_COLUMNS as readonly string[]).includes(h) &&
          h !== "employeeCode" &&
          h !== "cardSlug" &&
          h !== "createdAt"
      ),
    })
    if (inputRef.current) inputRef.current.value = ""
  }

  const valid = preview?.results.filter((r) => r.ok).length ?? 0
  const invalid = (preview?.results.length ?? 0) - valid

  function runImport() {
    if (!preview) return
    startTransition(async () => {
      const result = await importEmployeesAction(preview.csv)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(result.message)
      setSummary(result.data)
      onImported()
    })
  }

  function reset(next: boolean) {
    onOpenChange(next)
    if (!next) {
      setPreview(null)
      setSummary(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Import employees from CSV</DialogTitle>
          <DialogDescription>
            Each row is checked before anything is saved. Rows are matched to
            existing employees by <code className="font-mono">workEmail</code>;
            new employees get a code and QR token automatically.
          </DialogDescription>
        </DialogHeader>

        {!preview ? (
          <div className="grid gap-4">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-sm text-muted-foreground hover:bg-subtle"
            >
              <FileUpIcon className="size-5" />
              <span className="text-foreground">Choose a CSV file</span>
              <span className="text-xs">UTF-8, up to 2,000 rows</span>
            </button>
            <div className="rounded-lg border bg-subtle p-3">
              <p className="text-xs text-muted-foreground">
                Columns (first row must be the header):
              </p>
              <p className="mt-1 font-mono text-[11px] leading-relaxed break-all">
                {CSV_COLUMNS.join(", ")}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Required: firstName, lastName, workEmail, designation.{" "}
                <code className="font-mono">departmentCode</code> must match a
                department code, and{" "}
                <code className="font-mono">officeLocation</code> must match an
                office name.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid min-w-0 gap-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-mono text-xs">{preview.fileName}</span>
              <Badge variant="neutral" className="font-mono">
                {preview.results.length} rows
              </Badge>
              <Badge variant="success" className="font-mono">
                {valid} valid
              </Badge>
              {invalid ? (
                <Badge variant="danger" className="font-mono">
                  {invalid} invalid
                </Badge>
              ) : null}
            </div>

            {preview.missing.length ? (
              <Alert variant="destructive">
                <XCircleIcon />
                <AlertTitle>Missing required columns</AlertTitle>
                <AlertDescription className="font-mono text-xs">
                  {preview.missing.join(", ")}
                </AlertDescription>
              </Alert>
            ) : null}
            {preview.unknown.length ? (
              <Alert>
                <AlertTitle>Ignored columns</AlertTitle>
                <AlertDescription className="font-mono text-xs">
                  {preview.unknown.join(", ")}
                </AlertDescription>
              </Alert>
            ) : null}

            {summary ? (
              <Alert>
                <CheckCircle2Icon />
                <AlertTitle>
                  {summary.created} created · {summary.updated} updated ·{" "}
                  {summary.skipped.length + invalid} skipped
                </AlertTitle>
                {summary.skipped.length ? (
                  <AlertDescription>
                    <ul className="font-mono text-xs">
                      {summary.skipped.slice(0, 8).map((s) => (
                        <li key={s.line}>
                          line {s.line}: {s.reason}
                        </li>
                      ))}
                    </ul>
                  </AlertDescription>
                ) : null}
              </Alert>
            ) : null}

            <ScrollArea className="h-72 rounded-lg border">
              <Table>
                <TableHeader className="sticky top-0 bg-background">
                  <TableRow>
                    <TableHead className="w-14 text-xs">Line</TableHead>
                    <TableHead className="text-xs">Name</TableHead>
                    <TableHead className="text-xs">Work email</TableHead>
                    <TableHead className="text-xs">Dept</TableHead>
                    <TableHead className="text-xs">Result</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.results.map((r) => {
                    const raw = r.ok ? r.data : r.raw
                    return (
                      <TableRow key={r.line}>
                        <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                          {r.line}
                        </TableCell>
                        <TableCell className="text-sm">
                          {raw.firstName} {raw.lastName}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {raw.workEmail}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {raw.departmentCode || "—"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {r.ok ? (
                            <span className="text-success">Ready</span>
                          ) : (
                            <span className="text-destructive">
                              {r.errors.join("; ")}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />

        <DialogFooter className="sm:justify-between">
          <Button asChild variant="ghost" size="sm">
            <a href="/api/employees/template" download>
              <DownloadIcon data-icon="inline-start" />
              Download template
            </a>
          </Button>
          <div className="flex gap-2">
            {preview ? (
              <Button
                variant="outline"
                onClick={() => inputRef.current?.click()}
                disabled={pending}
              >
                Choose another file
              </Button>
            ) : null}
            {preview && !summary ? (
              <Button
                onClick={runImport}
                disabled={pending || valid === 0 || preview.missing.length > 0}
              >
                {pending ? <Loader2Icon className="animate-spin" /> : null}
                Import {valid} row{valid === 1 ? "" : "s"}
              </Button>
            ) : null}
            {summary ? (
              <Button onClick={() => reset(false)}>Done</Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

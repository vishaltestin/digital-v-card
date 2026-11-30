"use client"

import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ArrowLeftIcon, PrinterIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

export function PrintToolbar({
  count,
  layout,
  backHref,
}: {
  count: number
  layout: "badge" | "card"
  backHref: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function setLayout(next: string) {
    if (!next) return
    const params = new URLSearchParams(searchParams.toString())
    params.set("layout", next)
    router.replace(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="no-print sticky top-0 z-10 border-b bg-background">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-6">
        <Button asChild variant="ghost" size="sm">
          <Link href={backHref}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back
          </Link>
        </Button>
        <div className="flex items-center gap-3">
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={layout}
            onValueChange={setLayout}
          >
            <ToggleGroupItem value="badge">ID badge · 54×86 mm</ToggleGroupItem>
            <ToggleGroupItem value="card">
              Business card · 85×55 mm
            </ToggleGroupItem>
          </ToggleGroup>
          <span className="hidden font-mono text-xs text-muted-foreground tabular-nums sm:inline">
            {count} on A4
          </span>
          <Button size="sm" onClick={() => window.print()}>
            <PrinterIcon data-icon="inline-start" />
            Print
          </Button>
        </div>
      </div>
    </div>
  )
}

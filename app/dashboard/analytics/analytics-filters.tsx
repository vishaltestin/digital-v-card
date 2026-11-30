"use client"

import { useTransition } from "react"
import { usePathname, useRouter } from "next/navigation"
import { DownloadIcon, Loader2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function AnalyticsFilters({
  range,
  department,
  departments,
  canExport,
}: {
  range: number
  department: string
  departments: Array<{ id: string; name: string }>
  canExport: boolean
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()

  function go(next: { range?: number; department?: string }) {
    const params = new URLSearchParams({
      range: String(next.range ?? range),
      department: next.department ?? department,
    })
    startTransition(() =>
      router.push(`${pathname}?${params}`, { scroll: false })
    )
  }

  const exportHref = `/api/analytics/export?range=${range}&department=${encodeURIComponent(department)}`

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Tabs
        value={String(range)}
        onValueChange={(v) => go({ range: Number(v) })}
      >
        <TabsList>
          {[7, 30, 90].map((d) => (
            <TabsTrigger key={d} value={String(d)} className="px-3 font-mono">
              {d}d
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Select value={department} onValueChange={(v) => go({ department: v })}>
        <SelectTrigger className="w-48" aria-label="Department">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All departments</SelectItem>
          {departments.map((d) => (
            <SelectItem key={d.id} value={d.id}>
              {d.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {pending ? (
        <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
      ) : null}
      {canExport ? (
        <Button asChild variant="outline" size="sm" className="ml-auto">
          <a href={exportHref}>
            <DownloadIcon data-icon="inline-start" />
            Export CSV
          </a>
        </Button>
      ) : null}
    </div>
  )
}

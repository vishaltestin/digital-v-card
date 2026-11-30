"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { COUNTRY_CODES } from "@/lib/countries"

export function CountryCodeSelect({
  value,
  onChange,
  disabled,
  id,
}: {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  id?: string
}) {
  return (
    <Select
      value={value || "none"}
      onValueChange={(v) => onChange(v === "none" ? "" : v)}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        className="w-24 font-mono"
        aria-label="Country code"
      >
        <SelectValue placeholder="+00">{value || "—"}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">None</SelectItem>
        {COUNTRY_CODES.map((c) => (
          <SelectItem key={c.code} value={c.code}>
            <span className="font-mono">{c.code}</span>
            <span className="text-muted-foreground">{c.country}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

"use client"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export function ColorInput({
  value,
  onChange,
  onBlur,
  className,
  id,
  disabled,
  ...aria
}: {
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  className?: string
  id?: string
  disabled?: boolean
  "aria-invalid"?: boolean
  "aria-describedby"?: string
}) {
  const valid = /^#[0-9a-fA-F]{6}$/.test(value)
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <label
        className="relative size-8 shrink-0 cursor-pointer overflow-hidden rounded-md border"
        style={{ backgroundColor: valid ? value : "transparent" }}
      >
        <span className="sr-only">Pick colour</span>
        <input
          type="color"
          value={valid ? value : "#000000"}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
      <Input
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value.trim())}
        onBlur={onBlur}
        maxLength={7}
        className="font-mono uppercase"
        {...aria}
      />
    </div>
  )
}

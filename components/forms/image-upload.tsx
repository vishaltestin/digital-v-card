"use client"

import { useRef, useState } from "react"
import { ImageIcon, Trash2Icon, UploadIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Props = {
  value: string
  onChange: (dataUrl: string) => void
  /** Longest edge in px after resize. */
  maxSize?: number
  format?: "image/png" | "image/jpeg"
  /** Crop to a centred square (avatars). */
  square?: boolean
  shape?: "square" | "circle"
  label?: string
  disabled?: boolean
}

async function resizeImage(
  file: File,
  maxSize: number,
  format: string,
  square: boolean
): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error("Could not read that image"))
      el.src = url
    })
    let sx = 0
    let sy = 0
    let sw = img.naturalWidth
    let sh = img.naturalHeight
    if (square) {
      const side = Math.min(sw, sh)
      sx = (sw - side) / 2
      sy = (sh - side) / 2
      sw = side
      sh = side
    }
    const scale = Math.min(1, maxSize / Math.max(sw, sh))
    const w = Math.max(1, Math.round(sw * scale))
    const h = Math.max(1, Math.round(sh * scale))
    const canvas = document.createElement("canvas")
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("Canvas is not supported")
    if (format === "image/jpeg") {
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, w, h)
    }
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
    return canvas.toDataURL(format, 0.86)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function ImageUpload({
  value,
  onChange,
  maxSize = 256,
  format = "image/png",
  square = false,
  shape = "square",
  label = "Upload image",
  disabled,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setError(null)
    if (!/^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(file.type)) {
      setError("Choose a PNG, JPEG, WebP or SVG image")
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Images must be under 8 MB")
      return
    }
    setBusy(true)
    try {
      onChange(await resizeImage(file, maxSize, format, square))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div
        className={cn(
          "flex size-16 shrink-0 items-center justify-center overflow-hidden border bg-subtle",
          shape === "circle" ? "rounded-full" : "rounded-md"
        )}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URL preview
          <img src={value} alt="" className="size-full object-contain" />
        ) : (
          <ImageIcon className="size-5 text-muted-foreground" />
        )}
      </div>
      <div className="grid gap-1.5">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || busy}
            onClick={() => inputRef.current?.click()}
          >
            <UploadIcon data-icon="inline-start" />
            {busy ? "Processing…" : value ? "Replace" : label}
          </Button>
          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => onChange("")}
            >
              <Trash2Icon data-icon="inline-start" />
              Remove
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          {error ??
            `Resized to ${maxSize}px ${format === "image/png" ? "PNG" : "JPEG"} in your browser.`}
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  )
}

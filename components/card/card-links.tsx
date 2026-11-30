"use client"

import { useState, useSyncExternalStore } from "react"
import {
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  Loader2Icon,
  NfcIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

type NdefWriter = {
  write: (message: {
    records: Array<{ recordType: "url"; data: string }>
  }) => Promise<void>
}
declare global {
  interface Window {
    NDEFReader?: new () => NdefWriter
  }
}

const noop = () => () => {}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error("Clipboard is blocked in this browser")
    }
  }
  return (
    <div className="grid gap-1 px-4 py-2.5">
      <span className="text-2xs tracking-[0.06em] text-muted-foreground uppercase">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate font-mono text-xs">
          {value}
        </code>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={`Copy ${label}`}
          onClick={copy}
        >
          {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
        </Button>
        <Button
          asChild
          variant="ghost"
          size="icon-xs"
          aria-label={`Open ${label}`}
        >
          <a href={value} target="_blank" rel="noopener noreferrer">
            <ExternalLinkIcon />
          </a>
        </Button>
      </div>
    </div>
  )
}

/**
 * Public card link, short link and NFC tag URL for one employee, with a
 * "Write to NFC tag" button on browsers that implement Web NFC (Chrome on
 * Android). NFC taps are counted separately in analytics via `?src=nfc`.
 */
export function CardLinks({
  cardUrl,
  shortUrl,
  nfcUrl,
  disabled,
}: {
  cardUrl: string
  shortUrl: string
  nfcUrl: string
  disabled?: boolean
}) {
  const nfcSupported = useSyncExternalStore(
    noop,
    () => typeof window.NDEFReader === "function",
    () => false
  )
  const [writing, setWriting] = useState(false)

  async function writeTag() {
    if (!window.NDEFReader) return
    setWriting(true)
    try {
      const writer = new window.NDEFReader()
      toast.info("Hold an NFC tag or card against the back of your phone")
      await writer.write({ records: [{ recordType: "url", data: nfcUrl }] })
      toast.success("NFC tag written. Tapping it now opens this card.")
    } catch (error) {
      toast.error(
        error instanceof Error && error.name === "NotAllowedError"
          ? "NFC permission was denied"
          : "Could not write the tag. Make sure it is writable (NTAG213/215/216)."
      )
    } finally {
      setWriting(false)
    }
  }

  return (
    <div className="divide-y">
      <CopyRow label="Card link" value={cardUrl} />
      <CopyRow label="Short link" value={shortUrl} />
      <CopyRow label="NFC tag URL" value={nfcUrl} />
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted-foreground">
          {nfcSupported
            ? "Write the NFC URL to a blank NTAG213/215/216 sticker or card directly from this phone."
            : "Program NFC cards with any NFC writer app (or Chrome on Android) using the NFC tag URL as a URL/URI record."}
        </p>
        {nfcSupported ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={writeTag}
            disabled={writing || disabled}
            className="shrink-0"
          >
            {writing ? (
              <Loader2Icon data-icon="inline-start" className="animate-spin" />
            ) : (
              <NfcIcon data-icon="inline-start" />
            )}
            Write to NFC tag
          </Button>
        ) : null}
      </div>
    </div>
  )
}

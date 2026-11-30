"use client"

import { useMemo, useState } from "react"
import { CheckIcon, CopyIcon, MailIcon, Share2Icon } from "lucide-react"

import { SocialIcon } from "@/components/card/social-icon"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { renderQrSvg } from "@/lib/qr/render"

/**
 * Share sheet for a public card: native Web Share where available, plus copy
 * link, WhatsApp, e-mail, LinkedIn, X and an on-screen QR for in-person swaps.
 */
export function ShareCard({
  url,
  name,
  title,
  className,
  children,
}: {
  url: string
  name: string
  title: string
  className?: string
  /** Custom trigger content; defaults to an icon and "Share". */
  children?: React.ReactNode
}) {
  const [copied, setCopied] = useState(false)
  const qr = useMemo(
    () => renderQrSvg(url, { size: 220, fgColor: "#0F172A" }),
    [url]
  )
  const text = `${name} — ${title}`
  const links = [
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`,
      icon: (
        <svg
          viewBox="0 0 24 24"
          className="size-4"
          fill="currentColor"
          aria-hidden
        >
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3Z" />
        </svg>
      ),
    },
    {
      label: "Email",
      href: `mailto:?subject=${encodeURIComponent(`Contact card: ${name}`)}&body=${encodeURIComponent(`${text}\n${url}`)}`,
      icon: <MailIcon className="size-4" />,
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
      icon: <SocialIcon kind="linkedin" className="size-4" />,
    },
    {
      label: "X",
      href: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      icon: <SocialIcon kind="x" className="size-4" />,
    },
  ]

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  async function nativeShare(e: React.MouseEvent) {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      e.preventDefault()
      try {
        await navigator.share({ title: text, url })
      } catch {
        /* user dismissed the native sheet */
      }
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className={className}
          onClick={(e) => {
            // Mobile browsers: hand off to the OS share sheet directly.
            if (window.matchMedia("(pointer: coarse)").matches)
              void nativeShare(e)
          }}
        >
          {children ?? (
            <>
              <Share2Icon className="size-4" />
              Share
            </>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Share {name}&apos;s card</DialogTitle>
          <DialogDescription>
            Send the link or let someone scan this code from your screen.
          </DialogDescription>
        </DialogHeader>
        <div
          className="mx-auto size-44 rounded-md border bg-white p-2 [&_svg]:h-full [&_svg]:w-full"
          role="img"
          aria-label="QR code for this card link"
          dangerouslySetInnerHTML={{ __html: qr }}
        />
        <div className="flex items-center gap-2 rounded-md border bg-subtle p-1 pl-3">
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink-2">
            {url.replace(/^https?:\/\//, "")}
          </span>
          <button
            type="button"
            onClick={copy}
            className="inline-flex h-7 items-center gap-1 rounded-[5px] border bg-background px-2 text-xs font-medium hover:bg-muted"
          >
            {copied ? (
              <CheckIcon className="size-3.5 text-success" />
            ) : (
              <CopyIcon className="size-3.5" />
            )}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-1.5 rounded-md border py-2.5 text-[11px] font-medium text-ink-2 hover:bg-subtle hover:text-foreground"
            >
              {l.icon}
              {l.label}
            </a>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}

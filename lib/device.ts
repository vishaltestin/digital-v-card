import type { DeviceKind } from "@/generated/prisma/client"

const BOT =
  /bot|crawler|spider|preview|facebookexternalhit|slackbot|whatsapp\/|telegrambot|discordbot|linkedinbot|embedly|curl|wget|python-requests|headless/i

export function isBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return true
  return BOT.test(userAgent)
}

export function detectDevice(userAgent: string | null | undefined): DeviceKind {
  const ua = userAgent ?? ""
  if (/iPhone|iPad|iPod/i.test(ua)) return "IOS"
  if (/Android/i.test(ua)) return "ANDROID"
  if (/Macintosh|Windows|Linux|CrOS/i.test(ua)) return "DESKTOP"
  return "OTHER"
}

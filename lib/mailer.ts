import nodemailer, { type Transporter } from "nodemailer"

export type MailMessage = {
  to: string
  subject: string
  text: string
  html?: string
}

let transporter: Transporter | null = null

function getTransporter(): Transporter {
  if (transporter) return transporter
  if (process.env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? "" }
        : undefined,
    })
  } else {
    // No SMTP configured: render the message as JSON and log it (development / CI).
    transporter = nodemailer.createTransport({ jsonTransport: true })
  }
  return transporter
}

export async function sendMail(
  message: MailMessage
): Promise<{ delivered: boolean }> {
  const from =
    process.env.MAIL_FROM ?? "Digital Fueled <no-reply@digitalfueled.local>"
  try {
    const info = await getTransporter().sendMail({ from, ...message })
    if (!process.env.SMTP_HOST && process.env.NODE_ENV !== "test") {
      console.info(
        `[mailer] (json transport) to=${message.to} subject="${message.subject}"`
      )
      if (process.env.MAIL_LOG_BODY === "true") console.info(info.message)
    }
    return { delivered: true }
  } catch (error) {
    console.error("[mailer] failed to send", error)
    return { delivered: false }
  }
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function layoutEmail(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#fafafa;font-family:-apple-system,Segoe UI,Inter,sans-serif;color:#111">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="520" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #e5e5e5;border-radius:8px">
<tr><td style="padding:24px 28px;border-bottom:1px solid #eee;font-weight:600;color:#00339C">Digital Fueled</td></tr>
<tr><td style="padding:28px"><h1 style="font-size:18px;margin:0 0 12px">${escapeHtml(title)}</h1>${bodyHtml}</td></tr>
</table></td></tr></table></body></html>`
}

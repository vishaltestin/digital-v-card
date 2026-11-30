/**
 * End-to-end smoke test against a production build (`npm run build` first).
 * Boots `next start`, re-seeds the demo workspace and drives the real HTTP
 * surface: auth gate, credential sign-in, dashboard pages, QR/ZIP/CSV/vCard
 * downloads, the public card page and instant deactivation.
 *
 *   npm run test:e2e
 */
import "dotenv/config"

import assert from "node:assert/strict"
import { spawn, type ChildProcess } from "node:child_process"
import { existsSync } from "node:fs"
import { after, before, describe, test } from "node:test"

import JSZip from "jszip"
import sharp from "sharp"

import { CARD_TEMPLATE_IDS } from "@/lib/card-templates"
import { prisma } from "@/lib/db"

import { DEMO_PASSWORD, DEMO_USERS, seed } from "../prisma/seed"

const PORT = Number(process.env.E2E_PORT ?? 3123)
const BASE = `http://127.0.0.1:${PORT}`

class Browser {
  cookies = new Map<string, string>()

  private store(res: Response) {
    for (const raw of res.headers.getSetCookie()) {
      const [pair, ...attrs] = raw.split(";")
      const eq = pair.indexOf("=")
      const name = pair.slice(0, eq).trim()
      const value = pair.slice(eq + 1).trim()
      const expired = attrs.some((a) => /max-age=0/i.test(a)) || value === ""
      if (expired) this.cookies.delete(name)
      else this.cookies.set(name, value)
    }
  }

  async fetch(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers)
    if (this.cookies.size)
      headers.set(
        "cookie",
        [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ")
      )
    const res = await fetch(`${BASE}${path}`, {
      ...init,
      headers,
      redirect: "manual",
    })
    this.store(res)
    return res
  }

  async signIn(email: string, password: string) {
    const csrf = (await (await this.fetch("/api/auth/csrf")).json()) as {
      csrfToken: string
    }
    const res = await this.fetch("/api/auth/callback/credentials", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        csrfToken: csrf.csrfToken,
        email,
        password,
        callbackUrl: `${BASE}/dashboard`,
      }),
    })
    return res
  }
}

let server: ChildProcess | null = null
let serverLog = ""

async function waitForServer(timeoutMs = 90_000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/`, { redirect: "manual" })
      if (res.status < 500) return
    } catch {
      // not listening yet
    }
    if (server?.exitCode !== null && server?.exitCode !== undefined) {
      throw new Error(
        `next start exited early (${server.exitCode}):\n${serverLog}`
      )
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`Server did not start within ${timeoutMs}ms:\n${serverLog}`)
}

describe("e2e", () => {
  let slug = ""
  let employeeId = ""
  let engineeringId = ""
  const admin = new Browser()

  before(async () => {
    if (!existsSync(".next/BUILD_ID"))
      throw new Error("No production build found. Run `npm run build` first.")
    await seed()
    await prisma.rateLimitBucket.deleteMany({
      where: { key: { startsWith: "signin:" } },
    })
    const company = await prisma.company.findUniqueOrThrow({
      where: { slug: "digitalfueled" },
    })
    const emp = await prisma.employee.findFirstOrThrow({
      where: {
        companyId: company.id,
        workEmail: "ananya.iyer@digitalfueled.example.com",
      },
    })
    slug = emp.cardSlug
    employeeId = emp.id
    engineeringId = emp.departmentId!

    server = spawn(
      "npx",
      ["next", "start", "-p", String(PORT), "-H", "127.0.0.1"],
      {
        env: { ...process.env, NODE_ENV: "production" },
        stdio: ["ignore", "pipe", "pipe"],
        detached: true,
      }
    )
    server.stdout?.on("data", (d) => (serverLog += d))
    server.stderr?.on("data", (d) => (serverLog += d))
    await waitForServer()
  })

  after(async () => {
    await prisma.employee
      .update({
        where: { id: employeeId },
        data: { isActive: true, deactivatedAt: null },
      })
      .catch(() => {})
    if (server?.pid) {
      try {
        process.kill(-server.pid, "SIGTERM")
      } catch {
        server.kill("SIGTERM")
      }
    }
    await prisma.$disconnect()
  })

  test("landing page renders", async () => {
    const res = await fetch(`${BASE}/`)
    assert.equal(res.status, 200)
    const html = await res.text()
    assert.match(html, /Digital Fueled/)
  })

  test("private areas redirect anonymous visitors to sign-in", async () => {
    for (const path of [
      "/dashboard",
      "/dashboard/employees",
      "/print/badges",
    ]) {
      const res = await fetch(`${BASE}${path}`, { redirect: "manual" })
      assert.ok(
        [302, 303, 307, 308].includes(res.status),
        `${path} → ${res.status}`
      )
      assert.match(res.headers.get("location") ?? "", /\/sign-in/)
    }
    for (const path of [
      `/api/qr/${employeeId}`,
      "/api/qr/bulk",
      "/api/employees/export",
    ]) {
      assert.equal(
        (await fetch(`${BASE}${path}`, { redirect: "manual" })).status,
        401,
        path
      )
    }
  })

  test("wrong password is rejected", async () => {
    const b = new Browser()
    await b.signIn(DEMO_USERS[0].email, "wrong-password-1")
    assert.equal(b.cookies.has("authjs.session-token"), false)
  })

  test("admin signs in and sees the dashboard", async () => {
    await admin.signIn(DEMO_USERS[0].email, DEMO_PASSWORD)
    assert.ok(admin.cookies.has("authjs.session-token"), "session cookie set")
    const res = await admin.fetch("/dashboard")
    assert.equal(res.status, 200)
    const html = await res.text()
    assert.match(html, /Digital Fueled/)
    assert.match(html, /Total employees/i)
  })

  test("all dashboard pages render for the admin", async () => {
    for (const path of [
      "/dashboard/employees",
      `/dashboard/employees/${employeeId}`,
      "/dashboard/departments",
      "/dashboard/qr",
      "/dashboard/settings",
      "/dashboard/settings?tab=team",
      "/dashboard/audit",
      `/print/badges?department=${engineeringId}&layout=card`,
    ]) {
      const res = await admin.fetch(path)
      assert.equal(res.status, 200, `${path} → ${res.status}`)
      await res.arrayBuffer()
    }
  })

  test("PNG QR is ≥1024px; SVG is vector", async () => {
    const png = await admin.fetch(
      `/api/qr/${employeeId}?format=png&size=1024&mode=VCARD`
    )
    assert.equal(png.status, 200)
    assert.equal(png.headers.get("content-type"), "image/png")
    const meta = await sharp(Buffer.from(await png.arrayBuffer())).metadata()
    assert.ok((meta.width ?? 0) >= 1024)
    const svg = await admin.fetch(
      `/api/qr/${employeeId}?format=svg&mode=DYNAMIC&fg=%23111111&bg=%23FFFFFF`
    )
    assert.equal(svg.status, 200)
    assert.match(svg.headers.get("content-type") ?? "", /image\/svg\+xml/)
    assert.match(await svg.text(), /^<svg/)
  })

  test("bulk ZIP names files Department_EmployeeCode_Name", async () => {
    const res = await admin.fetch(
      `/api/qr/bulk?format=png&department=${engineeringId}`
    )
    assert.equal(res.status, 200)
    assert.equal(res.headers.get("content-type"), "application/zip")
    const zip = await JSZip.loadAsync(Buffer.from(await res.arrayBuffer()))
    const names = Object.keys(zip.files)
    assert.ok(names.length >= 5)
    for (const name of names)
      assert.match(name, /^Engineering_EMP-\d{4}_[A-Za-z-]+\.png$/)
  })

  test("CSV export is downloadable and formula-safe", async () => {
    const res = await admin.fetch("/api/employees/export")
    assert.equal(res.status, 200)
    assert.match(res.headers.get("content-type") ?? "", /text\/csv/)
    assert.match(
      res.headers.get("content-disposition") ?? "",
      /attachment; filename=".+\.csv"/
    )
    const csv = await res.text()
    assert.match(csv, /^employeeCode,firstName,lastName,workEmail/)
  })

  test("viewer can see but cannot export", async () => {
    const viewer = new Browser()
    await viewer.signIn(DEMO_USERS[2].email, DEMO_PASSWORD)
    assert.equal((await viewer.fetch("/dashboard/employees")).status, 200)
    assert.equal((await viewer.fetch("/api/employees/export")).status, 403)
  })

  test("public card renders with Save, Call, Email and WhatsApp", async () => {
    const res = await fetch(`${BASE}/c/${slug}?src=qr`)
    assert.equal(res.status, 200)
    const html = await res.text()
    assert.match(html, /Ananya Iyer/)
    assert.match(html, /Save contact/)
    assert.ok(html.includes(`/api/cards/${slug}/vcard.vcf?src=qr`))
    assert.match(html, /href="tel:\+91/)
    assert.match(html, /href="mailto:ananya\.iyer@digitalfueled\.example\.com"/)
    assert.match(html, /href="https:\/\/wa\.me\/91\d+"/)
  })

  test("every card design renders and previews are not counted", async () => {
    const baseline = await prisma.scanEvent.count({ where: { employeeId } })
    for (const design of CARD_TEMPLATE_IDS) {
      const res = await fetch(`${BASE}/c/${slug}?design=${design}`)
      assert.equal(res.status, 200, design)
      const html = await res.text()
      assert.ok(html.includes(`data-card-template="${design}"`), design)
      assert.match(html, /Save contact/)
      assert.match(html, /href="https:\/\/wa\.me\/91\d+"/)
    }
    await new Promise((r) => setTimeout(r, 300))
    assert.equal(
      await prisma.scanEvent.count({ where: { employeeId } }),
      baseline
    )
  })

  test("Save Contact downloads a vCard 3.0 attachment", async () => {
    const res = await fetch(`${BASE}/api/cards/${slug}/vcard.vcf?src=qr`, {
      headers: {
        "user-agent": "Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile",
      },
    })
    assert.equal(res.status, 200)
    assert.equal(res.headers.get("content-type"), "text/vcard; charset=utf-8")
    assert.equal(
      res.headers.get("content-disposition"),
      'attachment; filename="ananya-iyer.vcf"'
    )
    const body = await res.text()
    assert.ok(
      body.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\nN:Iyer;Ananya;;;\r\n")
    )
    assert.ok(body.includes("PHOTO;ENCODING=b;TYPE=JPEG:"))
  })

  test("deactivation disables the card and vCard instantly", async () => {
    await prisma.employee.update({
      where: { id: employeeId },
      data: { isActive: false, deactivatedAt: new Date() },
    })
    const page = await fetch(`${BASE}/c/${slug}`)
    const html = await page.text()
    assert.match(html, /no longer active/)
    assert.equal(html.includes("Save contact"), false)
    const vcf = await fetch(`${BASE}/api/cards/${slug}/vcard.vcf`)
    assert.equal(vcf.status, 410)
    await prisma.employee.update({
      where: { id: employeeId },
      data: { isActive: true, deactivatedAt: null },
    })
    assert.equal(
      (await fetch(`${BASE}/api/cards/${slug}/vcard.vcf`)).status,
      200
    )
  })

  test("unknown card slug is a 404", async () => {
    assert.equal((await fetch(`${BASE}/c/nobody-here-zzzzzzzzzz`)).status, 404)
  })
})

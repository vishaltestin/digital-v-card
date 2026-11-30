/**
 * Database integration tests (MySQL/MariaDB via the Prisma adapter).
 *   npm run test:portal   (uses TEST_DATABASE_URL, wiped on each run)
 */
import { hasTestDb } from "./helpers/test-env"

import assert from "node:assert/strict"
import { after, before, beforeEach, describe, test } from "node:test"

import { prisma } from "@/lib/db"
import { parseCsvObjects } from "@/lib/csv"
import { ForbiddenError } from "@/lib/rbac"
import {
  cardAllowedOnHost,
  channelFromSrc,
  lookupCard,
  vcardResponse,
} from "@/lib/services/cards"
import {
  acceptInvitation,
  createCompanyWithOnboarding,
  getInvitation,
  inviteMember,
  removeCustomDomain,
  saveLocation,
  setCustomDomain,
  updateCardDesign,
  verifyCustomDomain,
} from "@/lib/services/company"
import {
  findResetToken,
  hashResetToken,
  requestPasswordReset,
  resetPassword,
} from "@/lib/services/password-reset"
import type { ActorContext } from "@/lib/services/context"
import { ServiceError } from "@/lib/services/context"
import {
  listDepartments,
  saveDepartment,
  setDepartmentArchived,
} from "@/lib/services/departments"
import {
  createEmployee,
  csvTemplate,
  deleteEmployee,
  employeesToCsv,
  getEmployee,
  importEmployees,
  listEmployees,
  rotateQrToken,
  setEmployeesActive,
  updateEmployee,
} from "@/lib/services/employees"
import { buildQrZip } from "@/lib/services/qr-assets"
import {
  CSV_COLUMNS,
  EMPTY_EMPLOYEE,
  missingCsvColumns,
  validateCsvRecords,
  type EmployeeInput,
} from "@/lib/validation/people"
import { parseVCardLines, unfold } from "@/lib/vcard"
import { DEFAULT_CARD_FIELDS, DEFAULT_QR } from "@/lib/validation/company"
import { CARD_TEMPLATE_IDS, resolveCardTemplate } from "@/lib/card-templates"
import { buildCardView, SAMPLE_CARD } from "@/lib/card-view"

const opts = { skip: hasTestDb ? false : "TEST_DATABASE_URL is not set" }

async function wipe() {
  // Child tables first; FK cascades handle the rest.
  await prisma.scanEvent.deleteMany()
  await prisma.auditLog.deleteMany()
  await prisma.rateLimitBucket.deleteMany()
  await prisma.department.updateMany({ data: { headId: null } })
  await prisma.employee.deleteMany()
  await prisma.department.deleteMany()
  await prisma.invitation.deleteMany()
  await prisma.passwordResetToken.deleteMany()
  await prisma.company.deleteMany()
  await prisma.user.deleteMany()
}

let seq = 0
async function makeWorkspace(label: string) {
  seq++
  const user = await prisma.user.create({
    data: {
      name: `${label} Admin`,
      email: `admin-${seq}-${label.toLowerCase()}@example.com`,
      passwordHash: "x",
    },
  })
  const company = await createCompanyWithOnboarding(user.id, {
    name: `${label} Corp`,
    slug: `${label.toLowerCase()}-${seq}`,
    industry: "Technology",
    logoData: "",
    website: `https://${label.toLowerCase()}.example.com`,
    accentColor: "#2563eb",
    supportEmail: "",
    supportPhone: "",
    location: {
      name: "HQ",
      line1: "1 Main Street",
      line2: "",
      city: "Pune",
      region: "MH",
      postalCode: "411001",
      country: "India",
    },
  })
  const admin: ActorContext = {
    userId: user.id,
    companyId: company.id,
    role: "ADMIN",
  }
  const viewer: ActorContext = { ...admin, role: "VIEWER" }
  const hr: ActorContext = { ...admin, role: "HR_MANAGER" }
  return { user, company, admin, viewer, hr }
}

function employeeInput(overrides: Partial<EmployeeInput> = {}): EmployeeInput {
  return {
    ...EMPTY_EMPLOYEE,
    firstName: "Asha",
    lastName: "Kumar",
    workEmail: `asha.${Math.random().toString(36).slice(2, 8)}@example.com`,
    mobileCountryCode: "+91",
    mobileNumber: "98100 12345",
    designation: "Engineer",
    isActive: true,
    ...overrides,
  }
}

function vcfRequest(slug: string, ip = "203.0.113.10") {
  return new Request(`http://localhost/api/cards/${slug}/vcard.vcf?src=qr`, {
    headers: {
      "x-forwarded-for": ip,
      "user-agent":
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
    },
  })
}

describe("portal integration", opts, () => {
  before(async () => {
    await wipe()
  })
  after(async () => {
    await wipe()
    await prisma.$disconnect()
  })

  describe("onboarding", () => {
    test("creates company, primary office, admin membership and sequence atomically", async () => {
      const { company, user } = await makeWorkspace("Onb")
      const [membership, locations, sequence] = await Promise.all([
        prisma.membership.findFirst({
          where: { companyId: company.id, userId: user.id },
        }),
        prisma.officeLocation.findMany({ where: { companyId: company.id } }),
        prisma.numberSequence.findFirst({ where: { companyId: company.id } }),
      ])
      assert.equal(membership?.role, "ADMIN")
      assert.equal(locations.length, 1)
      assert.equal(locations[0].isPrimary, true)
      assert.equal(sequence?.value, 0)
      assert.equal(company.accentColor, "#2563EB")
      assert.deepEqual(company.qrDefaults, { ...DEFAULT_QR, showLogo: false })
    })

    test("rejects a duplicate workspace slug with a field error", async () => {
      const { company, user } = await makeWorkspace("Dup")
      await assert.rejects(
        createCompanyWithOnboarding(user.id, {
          name: "Another",
          slug: company.slug,
          industry: "Technology",
          logoData: "",
          website: "",
          accentColor: "#111111",
          supportEmail: "",
          supportPhone: "",
          location: {
            name: "HQ",
            line1: "1 Main Street",
            line2: "",
            city: "Pune",
            region: "",
            postalCode: "",
            country: "India",
          },
        }),
        (e: unknown) =>
          e instanceof ServiceError && e.fieldErrors?.slug !== undefined
      )
    })
  })

  describe("tenant isolation", () => {
    let a: Awaited<ReturnType<typeof makeWorkspace>>
    let b: Awaited<ReturnType<typeof makeWorkspace>>
    let aEmployeeId: string
    let aDepartmentId: string

    before(async () => {
      a = await makeWorkspace("Alpha")
      b = await makeWorkspace("Beta")
      const dept = await saveDepartment(a.admin, null, {
        name: "Engineering",
        code: "ENG",
        description: "",
        headId: "",
      })
      aDepartmentId = dept.id
      const emp = await createEmployee(
        a.admin,
        employeeInput({ departmentId: aDepartmentId })
      )
      aEmployeeId = emp.id
    })

    test("reads are scoped to the caller's company", async () => {
      assert.equal(await getEmployee(b.company.id, aEmployeeId), null)
      assert.equal((await listEmployees(b.company.id)).length, 0)
      assert.equal((await listEmployees(a.company.id)).length, 1)
      assert.equal((await listDepartments(b.company.id)).length, 0)
    })

    test("writes to another tenant's records are rejected", async () => {
      await assert.rejects(
        updateEmployee(b.admin, aEmployeeId, employeeInput()),
        /not found/i
      )
      await assert.rejects(deleteEmployee(b.admin, aEmployeeId), /not found/i)
      await assert.rejects(rotateQrToken(b.admin, aEmployeeId), /not found/i)
      assert.equal(await setEmployeesActive(b.admin, [aEmployeeId], false), 0)
      await assert.rejects(
        setDepartmentArchived(b.admin, aDepartmentId, true),
        /not found/i
      )
      const still = await getEmployee(a.company.id, aEmployeeId)
      assert.equal(still?.isActive, true)
    })

    test("cross-tenant relations cannot be attached", async () => {
      await assert.rejects(
        createEmployee(b.admin, employeeInput({ departmentId: aDepartmentId })),
        (e: unknown) =>
          e instanceof ServiceError && e.fieldErrors?.departmentId !== undefined
      )
      await assert.rejects(
        saveDepartment(b.admin, null, {
          name: "Sales",
          code: "SAL",
          description: "",
          headId: aEmployeeId,
        }),
        (e: unknown) =>
          e instanceof ServiceError && e.fieldErrors?.headId !== undefined
      )
    })

    test("bulk QR export only includes the caller's employees", async () => {
      const zip = await buildQrZip(b.company.id, {
        format: "svg",
        options: {
          mode: "VCARD",
          fgColor: "#111111",
          bgColor: "#FFFFFF",
          showLogo: false,
          size: 512,
        },
        baseUrl: "http://localhost:3000",
      })
      assert.equal(zip.count, 0)
      const own = await buildQrZip(a.company.id, {
        format: "svg",
        options: {
          mode: "VCARD",
          fgColor: "#111111",
          bgColor: "#FFFFFF",
          showLogo: false,
          size: 512,
        },
        baseUrl: "http://localhost:3000",
      })
      assert.equal(own.count, 1)
      assert.ok(own.buffer.length > 100)
    })

    test("the same work email and department code can exist in different companies", async () => {
      const email = "shared@example.com"
      await createEmployee(a.admin, employeeInput({ workEmail: email }))
      await createEmployee(b.admin, employeeInput({ workEmail: email }))
      await saveDepartment(b.admin, null, {
        name: "Engineering",
        code: "ENG",
        description: "",
        headId: "",
      })
    })
  })

  describe("RBAC", () => {
    test("viewers cannot write; HR managers can manage people but not settings", async () => {
      const ws = await makeWorkspace("Rbac")
      await assert.rejects(
        createEmployee(ws.viewer, employeeInput()),
        ForbiddenError
      )
      await assert.rejects(
        saveDepartment(ws.viewer, null, {
          name: "Ops",
          code: "OPS",
          description: "",
          headId: "",
        }),
        ForbiddenError
      )
      await assert.rejects(importEmployees(ws.viewer, []), ForbiddenError)
      const created = await createEmployee(ws.hr, employeeInput())
      assert.ok(created.id)
      await assert.rejects(
        saveLocation(ws.hr, null, {
          name: "Annex",
          line1: "2 Main Street",
          line2: "",
          city: "Pune",
          region: "",
          postalCode: "",
          country: "India",
        }),
        ForbiddenError
      )
      await assert.rejects(
        inviteMember(ws.hr, { email: "x@example.com", role: "VIEWER" }),
        ForbiddenError
      )
    })
  })

  describe("departments", () => {
    test("create, edit, search, archive and live employee counts", async () => {
      const ws = await makeWorkspace("Dept")
      const eng = await saveDepartment(ws.admin, null, {
        name: "Engineering",
        code: "eng",
        description: "Builds things",
        headId: "",
      })
      assert.equal(eng.code, "ENG")
      await assert.rejects(
        saveDepartment(ws.admin, null, {
          name: "Engine Room",
          code: "ENG",
          description: "",
          headId: "",
        }),
        (e: unknown) =>
          e instanceof ServiceError && e.fieldErrors?.code !== undefined
      )
      const head = await createEmployee(
        ws.admin,
        employeeInput({ departmentId: eng.id })
      )
      await createEmployee(ws.admin, employeeInput({ departmentId: eng.id }))
      await createEmployee(
        ws.admin,
        employeeInput({ departmentId: eng.id, isActive: false })
      )
      await saveDepartment(ws.admin, eng.id, {
        name: "Platform Engineering",
        code: "ENG",
        description: "",
        headId: head.id,
      })

      const [row] = await listDepartments(ws.company.id, { q: "platform" })
      assert.equal(row.name, "Platform Engineering")
      assert.equal(row.head?.id, head.id)
      assert.equal(row.activeEmployees, 2, "only active employees are counted")

      await setDepartmentArchived(ws.admin, eng.id, true)
      assert.equal((await listDepartments(ws.company.id)).length, 0)
      assert.equal(
        (await listDepartments(ws.company.id, { includeArchived: true }))
          .length,
        1
      )
      await setDepartmentArchived(ws.admin, eng.id, false)
      assert.equal((await listDepartments(ws.company.id)).length, 1)
    })
  })

  describe("employees", () => {
    let ws: Awaited<ReturnType<typeof makeWorkspace>>
    beforeEach(async () => {
      ws = await makeWorkspace("Emp")
    })

    test("create issues sequential codes, unique QR tokens and card slugs", async () => {
      const e1 = await createEmployee(
        ws.admin,
        employeeInput({ firstName: "Ravi", lastName: "Shah" })
      )
      const e2 = await createEmployee(
        ws.admin,
        employeeInput({ firstName: "Ravi", lastName: "Shah" })
      )
      assert.equal(e1.employeeCode, "EMP-0001")
      assert.equal(e2.employeeCode, "EMP-0002")
      assert.notEqual(e1.qrToken, e2.qrToken)
      assert.match(e1.cardSlug, /^ravi-shah-[a-z2-9]{10}$/)
      assert.notEqual(e1.cardSlug, e2.cardSlug)
      assert.equal(e1.qrVersion, 1)
      const audit = await prisma.auditLog.findFirst({
        where: { entityId: e1.id, action: "employee.created" },
      })
      assert.ok(audit, "creation is audited")
    })

    test("concurrent creates never reuse an employee code", async () => {
      const created = await Promise.all(
        Array.from({ length: 6 }, () =>
          createEmployee(ws.admin, employeeInput())
        )
      )
      const codes = new Set(created.map((e) => e.employeeCode))
      assert.equal(codes.size, 6)
    })

    test("updating card fields bumps the QR revision; unrelated edits do not", async () => {
      const e = await createEmployee(
        ws.admin,
        employeeInput({ designation: "Engineer" })
      )
      const base = {
        ...employeeInput(),
        workEmail: e.workEmail,
        firstName: e.firstName,
        lastName: e.lastName,
      }
      const r1 = await updateEmployee(ws.admin, e.id, {
        ...base,
        designation: "Senior Engineer",
      })
      assert.equal(r1.qrRegenerated, true)
      assert.equal(r1.employee.qrVersion, 2)
      assert.equal(
        r1.employee.cardSlug,
        e.cardSlug,
        "public slug is stable across edits"
      )
      const r2 = await updateEmployee(ws.admin, e.id, {
        ...base,
        designation: "Senior Engineer",
      })
      assert.equal(r2.qrRegenerated, false)
      assert.equal(r2.employee.qrVersion, 2)
    })

    test("duplicate work email in the same company is a field error", async () => {
      const e = await createEmployee(ws.admin, employeeInput())
      await assert.rejects(
        createEmployee(
          ws.admin,
          employeeInput({ workEmail: e.workEmail.toUpperCase() })
        ),
        (err: unknown) =>
          err instanceof ServiceError &&
          err.fieldErrors?.workEmail !== undefined
      )
    })

    test("validation rejects malformed input", async () => {
      await assert.rejects(
        createEmployee(ws.admin, employeeInput({ workEmail: "nope" }))
      )
      await assert.rejects(
        createEmployee(
          ws.admin,
          employeeInput({ linkedinUrl: "https://example.com/me" })
        )
      )
      await assert.rejects(
        createEmployee(
          ws.admin,
          employeeInput({ mobileCountryCode: "", mobileNumber: "98100 12345" })
        )
      )
    })

    test("rotating the QR token changes token and slug; old slug stops resolving", async () => {
      const e = await createEmployee(ws.admin, employeeInput())
      const rotated = await rotateQrToken(ws.admin, e.id)
      assert.notEqual(rotated.qrToken, e.qrToken)
      assert.notEqual(rotated.cardSlug, e.cardSlug)
      assert.equal((await lookupCard(e.cardSlug)).status, "missing")
      assert.equal((await lookupCard(rotated.cardSlug)).status, "active")
    })

    test("delete removes the employee and its scans", async () => {
      const e = await createEmployee(ws.admin, employeeInput())
      await prisma.scanEvent.create({
        data: { companyId: ws.company.id, employeeId: e.id, kind: "VIEW" },
      })
      await deleteEmployee(ws.admin, e.id)
      assert.equal(await getEmployee(ws.company.id, e.id), null)
      assert.equal(
        await prisma.scanEvent.count({ where: { employeeId: e.id } }),
        0
      )
    })

    test("list filters by search, department and status", async () => {
      const dept = await saveDepartment(ws.admin, null, {
        name: "Sales",
        code: "SAL",
        description: "",
        headId: "",
      })
      await createEmployee(
        ws.admin,
        employeeInput({ firstName: "Zara", departmentId: dept.id })
      )
      await createEmployee(
        ws.admin,
        employeeInput({ firstName: "Omar", isActive: false })
      )
      assert.equal(
        (await listEmployees(ws.company.id, { q: "zara" })).length,
        1
      )
      assert.equal(
        (await listEmployees(ws.company.id, { departmentId: dept.id })).length,
        1
      )
      assert.equal(
        (await listEmployees(ws.company.id, { status: "inactive" })).length,
        1
      )
      assert.equal(
        (await listEmployees(ws.company.id, { status: "active" })).length,
        1
      )
    })

    test("CSV export neutralises formula injection", async () => {
      await createEmployee(
        ws.admin,
        employeeInput({
          firstName: "=cmd|' /C calc'!A0",
          designation: "@SUM(1+1)",
        })
      )
      const csv = employeesToCsv(await listEmployees(ws.company.id))
      assert.ok(csv.includes("'=cmd"))
      assert.ok(csv.includes("'@SUM"))
      assert.equal(/(^|,)=cmd/m.test(csv), false)
    })
  })

  describe("public card & .vcf endpoint", () => {
    test("serves text/vcard with attachment filename, photo and scan tracking", async () => {
      const ws = await makeWorkspace("Card")
      const avatar =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
      const e = await createEmployee(
        ws.admin,
        employeeInput({
          firstName: "Zoë",
          lastName: "D'Souza",
          avatarData: avatar,
        })
      )
      const res = await vcardResponse(vcfRequest(e.cardSlug), e.cardSlug)
      assert.equal(res.status, 200)
      assert.equal(res.headers.get("content-type"), "text/vcard; charset=utf-8")
      assert.equal(
        res.headers.get("content-disposition"),
        'attachment; filename="zoe-d-souza.vcf"'
      )
      assert.equal(res.headers.get("cache-control"), "no-store")
      const body = await res.text()
      assert.ok(body.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n"))
      assert.ok(body.endsWith("END:VCARD\r\n"))
      const lines = parseVCardLines(body)
      assert.ok(
        lines.find((l) => l.name === "N")?.value.startsWith("D'Souza;Zoë")
      )
      assert.ok(unfold(body).includes("PHOTO;ENCODING=b;TYPE=PNG:iVBOR"))
      const saves = await prisma.scanEvent.findMany({
        where: { employeeId: e.id },
      })
      assert.equal(saves.length, 1)
      assert.equal(saves[0].kind, "SAVE")
      assert.equal(saves[0].channel, "QR")
      assert.equal(saves[0].device, "IOS")
    })

    test("deactivated employees are blocked immediately (410) and restored on reactivation", async () => {
      const ws = await makeWorkspace("Block")
      const e = await createEmployee(ws.admin, employeeInput())
      assert.equal((await lookupCard(e.cardSlug)).status, "active")

      assert.equal(await setEmployeesActive(ws.admin, [e.id], false), 1)
      assert.equal((await lookupCard(e.cardSlug)).status, "inactive")
      const blocked = await vcardResponse(vcfRequest(e.cardSlug), e.cardSlug)
      assert.equal(blocked.status, 410)
      assert.equal(
        await prisma.scanEvent.count({ where: { employeeId: e.id } }),
        0,
        "blocked requests are not tracked"
      )
      const row = await prisma.employee.findUniqueOrThrow({
        where: { id: e.id },
      })
      assert.ok(row.deactivatedAt)

      await setEmployeesActive(ws.admin, [e.id], true)
      const ok = await vcardResponse(vcfRequest(e.cardSlug), e.cardSlug)
      assert.equal(ok.status, 200)
    })

    test("unknown or malformed slugs return 404", async () => {
      assert.equal(
        (
          await vcardResponse(
            vcfRequest("does-not-exist-1234"),
            "does-not-exist-1234"
          )
        ).status,
        404
      )
      assert.equal(
        (await vcardResponse(vcfRequest("../../etc"), "../../etc")).status,
        404
      )
    })

    test("bots are not counted as scans", async () => {
      const ws = await makeWorkspace("Bot")
      const e = await createEmployee(ws.admin, employeeInput())
      const req = new Request(
        `http://localhost/api/cards/${e.cardSlug}/vcard.vcf`,
        {
          headers: {
            "user-agent": "Slackbot-LinkExpanding 1.0",
            "x-forwarded-for": "198.51.100.7",
          },
        }
      )
      assert.equal((await vcardResponse(req, e.cardSlug)).status, 200)
      assert.equal(
        await prisma.scanEvent.count({ where: { employeeId: e.id } }),
        0
      )
    })

    test("the endpoint is rate limited per IP", async () => {
      const ws = await makeWorkspace("Rate")
      const e = await createEmployee(ws.admin, employeeInput())
      await prisma.rateLimitBucket.create({
        data: {
          key: "vcf:192.0.2.99",
          count: 120,
          expiresAt: new Date(Date.now() + 60_000),
        },
      })
      const res = await vcardResponse(
        vcfRequest(e.cardSlug, "192.0.2.99"),
        e.cardSlug
      )
      assert.equal(res.status, 429)
      assert.ok(Number(res.headers.get("retry-after")) > 0)
    })
  })

  describe("bulk CSV import", () => {
    // Files built from the original template (no social columns) must keep working.
    const header =
      "firstName,lastName,workEmail,personalEmail,mobileCountryCode,mobileNumber,workCountryCode,workNumber,designation,departmentCode,officeLocation,website,linkedinUrl,bio,isActive"

    test("template and export include the social columns", () => {
      const templateHeader = csvTemplate()
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)[0]
      assert.equal(templateHeader, CSV_COLUMNS.join(","))
      assert.equal(
        templateHeader,
        "firstName,lastName,workEmail,personalEmail,mobileCountryCode,mobileNumber,workCountryCode,workNumber,designation,departmentCode,officeLocation,website,linkedinUrl,xUrl,instagramUrl,facebookUrl,youtubeUrl,bio,isActive"
      )
      const [row] = validateCsvRecords(parseCsvObjects(csvTemplate()).records)
      assert.equal(row.ok, true)
    })

    test("imports social links and legacy files leave them untouched", async () => {
      const ws = await makeWorkspace("Social")
      const full = [
        CSV_COLUMNS.join(","),
        "Ira,Sen,ira@acme.com,,+91,98100 33333,,,Designer,,,,https://www.linkedin.com/in/ira,https://x.com/ira,https://instagram.com/ira,,https://youtube.com/@ira,,true",
        "Bad,Link,bad@acme.com,,,,,,Designer,,,,,https://facebook.com/nope,,,,,true",
      ].join("\n")
      const results = validateCsvRecords(parseCsvObjects(full).records)
      assert.equal(results[0].ok, true)
      assert.equal(results[1].ok, false)
      if (!results[1].ok) assert.match(results[1].errors.join(" "), /xUrl/)
      await importEmployees(
        ws.hr,
        results.flatMap((r) => (r.ok ? [{ line: r.line, data: r.data }] : []))
      )
      const ira = (await listEmployees(ws.company.id, { q: "ira" }))[0]
      assert.equal(ira.xUrl, "https://x.com/ira")
      assert.equal(ira.youtubeUrl, "https://youtube.com/@ira")
      assert.equal(ira.facebookUrl, null)

      const legacy = [
        header,
        "Ira,Sen,ira@acme.com,,+91,98100 33333,,,Lead Designer,,,,https://www.linkedin.com/in/ira,,true",
      ].join("\n")
      const legacyRows = validateCsvRecords(parseCsvObjects(legacy).records)
      await importEmployees(
        ws.hr,
        legacyRows.flatMap((r) =>
          r.ok ? [{ line: r.line, data: r.data }] : []
        )
      )
      const after = await getEmployee(ws.company.id, ira.id)
      assert.equal(after?.designation, "Lead Designer")
      assert.equal(after?.xUrl, "https://x.com/ira")
      assert.equal(after?.instagramUrl, "https://instagram.com/ira")
      assert.match(
        employeesToCsv([after!]).split("\r\n")[0],
        /linkedinUrl,xUrl,instagramUrl,facebookUrl,youtubeUrl,bio/
      )
    })

    test("validates every row with line numbers and reports missing columns", () => {
      const csv = [
        header,
        "Asha,Rao,asha@acme.com,,+91,98100 12345,,,Engineer,ENG,HQ,,,,true",
        ",Nair,bad-email,,,,,,X,,,,,,maybe",
        "Dev,Patel,ASHA@acme.com,,+91,98100 22222,,,Manager,,,,,,",
        'Lin,"Chen, Jr.",lin@acme.com,,+1,415 555 0100,,,"Head of ""Ops""",,,https://acme.com,https://www.linkedin.com/in/lin,"Multi\nline",no',
      ].join("\r\n")
      const { headers, records } = parseCsvObjects(csv)
      assert.deepEqual(missingCsvColumns(headers), [])
      assert.deepEqual(missingCsvColumns(["firstName", "email"]), [
        "lastName",
        "workEmail",
        "designation",
      ])

      const results = validateCsvRecords(records)
      assert.equal(results.length, 4)
      assert.equal(results[0].ok, true)
      const bad = results[1]
      assert.equal(bad.ok, false)
      assert.equal(bad.line, 3)
      if (!bad.ok) {
        const joined = bad.errors.join(" | ")
        assert.match(joined, /firstName/)
        assert.match(joined, /workEmail/)
        assert.match(joined, /designation/)
        assert.match(joined, /isActive/)
      }
      assert.equal(
        results[2].ok,
        false,
        "duplicate email (case-insensitive) is rejected"
      )
      const lin = results[3]
      assert.equal(lin.ok, true)
      if (lin.ok) {
        assert.equal(lin.data.lastName, "Chen, Jr.")
        assert.equal(lin.data.designation, 'Head of "Ops"')
        assert.equal(lin.data.isActive, false)
      }
    })

    test("imports valid rows, updates by work email and skips unknown references", async () => {
      const ws = await makeWorkspace("Imp")
      await saveDepartment(ws.admin, null, {
        name: "Engineering",
        code: "ENG",
        description: "",
        headId: "",
      })
      const csv = [
        header,
        "Asha,Rao,asha@acme.com,,+91,98100 12345,,,Engineer,eng,hq,,,,true",
        "Ben,Lee,ben@acme.com,,+65,9123 4567,,,Designer,,,,,,true",
        "Cara,Diaz,cara@acme.com,,,,,,Analyst,FIN,,,,,true",
        "Dan,Roy,dan@acme.com,,,,,,Analyst,,Mars Base,,,,true",
      ].join("\n")
      const rows = validateCsvRecords(parseCsvObjects(csv).records).flatMap(
        (r) => (r.ok ? [{ line: r.line, data: r.data }] : [])
      )
      const first = await importEmployees(ws.hr, rows)
      assert.equal(first.created, 2)
      assert.equal(first.updated, 0)
      assert.deepEqual(
        first.skipped.map((s) => s.line),
        [4, 5]
      )
      const asha = (await listEmployees(ws.company.id, { q: "asha" }))[0]
      assert.equal(asha.department?.code, "ENG")
      assert.equal(asha.officeLocation?.name, "HQ")
      assert.equal(asha.employeeCode, "EMP-0001")

      const again = await importEmployees(
        ws.hr,
        rows.slice(0, 1).map((r) => ({
          ...r,
          data: { ...r.data, designation: "Staff Engineer" },
        }))
      )
      assert.equal(again.created, 0)
      assert.equal(again.updated, 1)
      const updated = await getEmployee(ws.company.id, asha.id)
      assert.equal(updated?.designation, "Staff Engineer")
      assert.equal(updated?.qrVersion, 2)
      assert.equal(updated?.cardSlug, asha.cardSlug)
    })
  })

  describe("team invitations", () => {
    test("invite → accept with a new account creates the membership once", async () => {
      const ws = await makeWorkspace("Team")
      const { invitation, link } = await inviteMember(ws.admin, {
        email: "New.Hire@Example.com",
        role: "HR_MANAGER",
      })
      assert.ok(link.endsWith(`/invite/${invitation.token}`))
      assert.equal(invitation.email, "new.hire@example.com")
      const accepted = await acceptInvitation(invitation.token, {
        newAccount: { name: "New Hire", password: "longpassword1" },
      })
      const membership = await prisma.membership.findFirst({
        where: { userId: accepted.userId, companyId: ws.company.id },
      })
      assert.equal(membership?.role, "HR_MANAGER")
      assert.equal(
        await getInvitation(invitation.token),
        null,
        "tokens are single-use"
      )
      await assert.rejects(
        acceptInvitation(invitation.token, { userId: accepted.userId }),
        /invalid or has expired/
      )
    })

    test("expired invitations cannot be accepted", async () => {
      const ws = await makeWorkspace("Expired")
      const { invitation } = await inviteMember(ws.admin, {
        email: "late@example.com",
        role: "VIEWER",
      })
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { expiresAt: new Date(Date.now() - 1000) },
      })
      assert.equal(await getInvitation(invitation.token), null)
    })
  })

  describe("card designs", () => {
    test("company default, employee override and apply-to-all", async () => {
      const ws = await makeWorkspace("Design")
      const a = await createEmployee(ws.admin, employeeInput())
      const b = await createEmployee(
        ws.admin,
        employeeInput({ firstName: "Ravi", cardTemplate: "midnight" })
      )
      const look = async (slug: string) => {
        const r = await lookupCard(slug)
        assert.equal(r.status, "active")
        const card = r.status === "active" ? r.card : null
        return resolveCardTemplate(
          card!.cardTemplate,
          card!.company.cardTemplate
        )
      }
      assert.equal(await look(a.cardSlug), "classic")
      assert.equal(await look(b.cardSlug), "midnight")

      await assert.rejects(
        updateCardDesign(ws.hr, { template: "bold" }),
        ForbiddenError
      )
      await assert.rejects(
        updateCardDesign(ws.admin, { template: "neon" }),
        /Pick a card design/
      )

      const kept = await updateCardDesign(ws.admin, { template: "elegant" })
      assert.equal(kept.overridesCleared, 0)
      assert.equal(await look(a.cardSlug), "elegant")
      assert.equal(await look(b.cardSlug), "midnight")

      const reset = await updateCardDesign(ws.admin, {
        template: "spotlight",
        applyToAll: true,
      })
      assert.equal(reset.overridesCleared, 1)
      assert.equal(await look(b.cardSlug), "spotlight")

      // Clearing an override from the editor falls back to the company design.
      await updateEmployee(ws.admin, a.id, {
        ...employeeInput({ workEmail: a.workEmail }),
        cardTemplate: "bold",
      })
      assert.equal(await look(a.cardSlug), "bold")
      await updateEmployee(ws.admin, a.id, {
        ...employeeInput({ workEmail: a.workEmail }),
        cardTemplate: "",
      })
      assert.equal(await look(a.cardSlug), "spotlight")

      const audit = await prisma.auditLog.findFirst({
        where: {
          companyId: ws.company.id,
          action: "company.card_design_updated",
        },
        orderBy: { createdAt: "desc" },
      })
      assert.deepEqual(audit?.metadata, {
        template: "spotlight",
        overridesCleared: 1,
      })
    })

    test("every design renders the same contact data", () => {
      for (const id of CARD_TEMPLATE_IDS) {
        const view = buildCardView(SAMPLE_CARD, DEFAULT_CARD_FIELDS, {
          shareUrl: "https://cards.example.com/c/x",
          channel: "nfc",
          template: id,
        })
        assert.equal(view.template, id)
        assert.ok(view.vcfHref.endsWith("vcard.vcf?src=nfc"))
        assert.deepEqual(
          view.actions.map((x) => x.kind),
          ["call", "email", "whatsapp"]
        )
        assert.match(view.accentInk, /^#[0-9A-F]{6}$/)
      }
      const dark = buildCardView(SAMPLE_CARD, DEFAULT_CARD_FIELDS, {
        shareUrl: "x",
        template: "midnight",
      })
      // Navy brand accent is lifted so it stays legible on the dark card.
      assert.notEqual(dark.accentInk, dark.accent)
      assert.equal(resolveCardTemplate("bogus", null), "classic")
    })
  })

  describe("custom domains", () => {
    test("admin connects, verifies via TXT and cards are host-scoped", async () => {
      const ws = await makeWorkspace("Domain")
      const other = await makeWorkspace("Elsewhere")
      const record = await setCustomDomain(ws.admin, {
        domain: "https://Cards.Domain-Example.com/path",
      })
      assert.equal(record.domain, "cards.domain-example.com")
      assert.equal(record.host, "_digitalfueled.cards.domain-example.com")
      assert.match(record.value, /^df-verify=[a-z2-9]{24}$/)

      await assert.rejects(
        setCustomDomain(other.admin, { domain: "cards.domain-example.com" }),
        /already connected/
      )
      await assert.rejects(
        setCustomDomain(ws.hr, { domain: "x.example.org" }),
        ForbiddenError
      )

      await assert.rejects(
        verifyCustomDomain(ws.admin, async () => [["df-verify=wrong"]]),
        /TXT record not found/
      )
      await verifyCustomDomain(ws.admin, async (host) => {
        assert.equal(host, record.host)
        // TXT values may arrive split into chunks.
        return [[record.value.slice(0, 8), record.value.slice(8)]]
      })
      const company = await prisma.company.findUniqueOrThrow({
        where: { id: ws.company.id },
      })
      assert.ok(company.customDomainVerifiedAt)

      const host = "cards.domain-example.com:443"
      assert.equal(
        await cardAllowedOnHost(
          { companyId: ws.company.id },
          host,
          "localhost:3000"
        ),
        true
      )
      assert.equal(
        await cardAllowedOnHost(
          { companyId: other.company.id },
          host,
          "localhost:3000"
        ),
        false
      )
      assert.equal(
        await cardAllowedOnHost(
          { companyId: other.company.id },
          "localhost:3000",
          "localhost:3000"
        ),
        true
      )

      await removeCustomDomain(ws.admin)
      const cleared = await prisma.company.findUniqueOrThrow({
        where: { id: ws.company.id },
      })
      assert.equal(cleared.customDomain, null)
      assert.equal(cleared.customDomainVerifiedAt, null)
      const actions = await prisma.auditLog.findMany({
        where: {
          companyId: ws.company.id,
          action: { startsWith: "company.domain_" },
        },
        select: { action: true },
      })
      assert.deepEqual(actions.map((a) => a.action).sort(), [
        "company.domain_added",
        "company.domain_removed",
        "company.domain_verified",
      ])
    })

    test("scan channel is derived from the src parameter", () => {
      assert.equal(channelFromSrc("qr"), "QR")
      assert.equal(channelFromSrc("nfc"), "NFC")
      assert.equal(channelFromSrc(null), "LINK")
      assert.equal(channelFromSrc("whatever"), "LINK")
    })
  })

  describe("password reset", () => {
    const baseUrl = "http://localhost:3000"

    test("issues a hashed one-time token and updates the password", async () => {
      const user = await prisma.user.create({
        data: {
          name: "Reset Me",
          email: "reset.me@example.com",
          passwordHash: "old",
        },
      })
      const { token } = await requestPasswordReset(
        { email: "Reset.Me@example.com" },
        { ip: "198.51.100.1", baseUrl }
      )
      assert.ok(token)
      const stored = await prisma.passwordResetToken.findFirstOrThrow({
        where: { userId: user.id },
      })
      assert.equal(stored.tokenHash, hashResetToken(token!))
      assert.notEqual(stored.tokenHash, token)
      assert.equal((await findResetToken(token!))?.email, user.email)

      await assert.rejects(
        resetPassword(token!, {
          password: "newpassword1",
          confirm: "different1",
        }),
        /Passwords do not match|highlighted/
      )
      const result = await resetPassword(token!, {
        password: "brand-new-pass-1",
        confirm: "brand-new-pass-1",
      })
      assert.equal(result.email, user.email)
      const updated = await prisma.user.findUniqueOrThrow({
        where: { id: user.id },
      })
      assert.notEqual(updated.passwordHash, "old")

      // Single use.
      assert.equal(await findResetToken(token!), null)
      await assert.rejects(
        resetPassword(token!, {
          password: "another-pass-2",
          confirm: "another-pass-2",
        }),
        /invalid or has expired/
      )
    })

    test("unknown emails look identical and a new link revokes the old one", async () => {
      const unknown = await requestPasswordReset(
        { email: "nobody@example.com" },
        { ip: "198.51.100.2", baseUrl }
      )
      assert.deepEqual(unknown, { accepted: true })

      await prisma.user.create({
        data: { name: "Twice", email: "twice@example.com", passwordHash: "x" },
      })
      const first = await requestPasswordReset(
        { email: "twice@example.com" },
        { ip: "198.51.100.3", baseUrl }
      )
      const second = await requestPasswordReset(
        { email: "twice@example.com" },
        { ip: "198.51.100.3", baseUrl }
      )
      assert.equal(await findResetToken(first.token!), null)
      assert.ok(await findResetToken(second.token!))

      await prisma.passwordResetToken.updateMany({
        where: { tokenHash: hashResetToken(second.token!) },
        data: { expiresAt: new Date(Date.now() - 1000) },
      })
      assert.equal(await findResetToken(second.token!), null)
    })
  })
})

/**
 * Idempotent demo seed. Safe to run repeatedly: users, company, offices,
 * departments and employees are upserted on natural keys; QR tokens and card
 * slugs are kept once created; scan events for the demo company are rebuilt
 * deterministically for the trailing 90 days.
 *
 *   npm run db:seed
 */
import "dotenv/config"
import path from "node:path"

import bcrypt from "bcryptjs"
import sharp from "sharp"

import type {
  DeviceKind,
  ScanChannel,
  ScanKind,
} from "@/generated/prisma/client"
import { prisma } from "@/lib/db"
import { formatSequence } from "@/lib/sequence"
import { cardSlugFor, randomToken } from "@/lib/tokens"
import { DEFAULT_CARD_FIELDS, DEFAULT_QR } from "@/lib/validation/company"

export const DEMO_PASSWORD = "Cardline2026!"
export const DEMO_USERS = [
  {
    email: "admin@digitalfueled.demo",
    name: "Aarav Malhotra",
    role: "ADMIN" as const,
  },
  {
    email: "hr@digitalfueled.demo",
    name: "Kavya Menon",
    role: "HR_MANAGER" as const,
  },
  {
    email: "viewer@digitalfueled.demo",
    name: "Rohan Batra",
    role: "VIEWER" as const,
  },
]

const COMPANY = {
  slug: "digitalfueled",
  name: "Digital Fueled",
  industry: "Technology",
  website: "https://digitalfueled.example.com",
  supportEmail: "people@digitalfueled.example.com",
  supportPhone: "+91 11 4710 2200",
  accentColor: "#00339C",
}

const EMAIL_DOMAIN = "digitalfueled.example.com"

/** Earlier builds seeded "Meridian Systems"; renamed in place to keep IDs and card links. */
const LEGACY = {
  slug: "meridian",
  emailDomain: "meridian.example.com",
  userDomain: "meridian.demo",
}

const LOCATIONS = [
  {
    key: "del",
    name: "Delhi HQ",
    line1: "7th Floor, Statesman House, 148 Barakhamba Road",
    line2: "Connaught Place",
    city: "New Delhi",
    region: "Delhi",
    postalCode: "110001",
    country: "India",
    isPrimary: true,
  },
  {
    key: "blr",
    name: "Bengaluru",
    line1: "WeWork Galaxy, 43 Residency Road",
    line2: null,
    city: "Bengaluru",
    region: "Karnataka",
    postalCode: "560025",
    country: "India",
    isPrimary: false,
  },
] as const

const DEPARTMENTS = [
  {
    code: "ENG",
    name: "Engineering",
    description: "Platform, product engineering and infrastructure.",
  },
  {
    code: "SAL",
    name: "Sales",
    description: "Enterprise and mid-market sales, partnerships.",
  },
  {
    code: "OPS",
    name: "Operations",
    description: "Finance, facilities, IT and people operations.",
  },
  { code: "LEAD", name: "Leadership", description: "Executive team." },
] as const

type SeedEmployee = {
  first: string
  last: string
  title: string
  dept: (typeof DEPARTMENTS)[number]["code"]
  office: (typeof LOCATIONS)[number]["key"]
  mobile: string
  work?: string
  personal?: string
  linkedin?: string
  x?: string
  instagram?: string
  youtube?: string
  bio?: string
  head?: boolean
  inactive?: boolean
}

const EMPLOYEES: SeedEmployee[] = [
  {
    first: "Ishita",
    last: "Rao",
    title: "Chief Executive Officer",
    dept: "LEAD",
    office: "del",
    mobile: "98110 40021",
    work: "11 4710 2201",
    linkedin: "https://www.linkedin.com/in/ishitarao",
    x: "https://x.com/ishitarao",
    bio: "Founded Digital Fueled in 2017. Previously led payments infrastructure at a large fintech.",
    head: true,
  },
  {
    first: "Vikram",
    last: "Sethi",
    title: "Chief Technology Officer",
    dept: "LEAD",
    office: "blr",
    mobile: "98450 11873",
    work: "80 4170 9900",
    linkedin: "https://www.linkedin.com/in/vikramsethi",
    bio: "Owns architecture, security and the engineering org.",
  },
  {
    first: "Ananya",
    last: "Iyer",
    title: "VP Engineering",
    dept: "ENG",
    office: "blr",
    mobile: "99001 23456",
    work: "80 4170 9910",
    linkedin: "https://www.linkedin.com/in/ananyaiyer",
    x: "https://x.com/ananyaiyer",
    instagram: "https://instagram.com/ananya.builds",
    youtube: "https://youtube.com/@ananyaiyer",
    head: true,
  },
  {
    first: "Rahul",
    last: "Verma",
    title: "Staff Software Engineer",
    dept: "ENG",
    office: "blr",
    mobile: "97412 88310",
    personal: "rahul.verma.dev@gmail.com",
    linkedin: "https://www.linkedin.com/in/rahulverma",
  },
  {
    first: "Meera",
    last: "Kapoor",
    title: "Senior Frontend Engineer",
    dept: "ENG",
    office: "del",
    mobile: "98101 55672",
    linkedin: "https://www.linkedin.com/in/meerakapoor",
  },
  {
    first: "Arjun",
    last: "Nair",
    title: "Site Reliability Engineer",
    dept: "ENG",
    office: "blr",
    mobile: "96324 70119",
  },
  {
    first: "Sneha",
    last: "Kulkarni",
    title: "Product Designer",
    dept: "ENG",
    office: "blr",
    mobile: "99860 31245",
    linkedin: "https://www.linkedin.com/in/snehakulkarni",
    bio: "Design systems and the mobile card experience.",
  },
  {
    first: "Karan",
    last: "Gill",
    title: "Backend Engineer",
    dept: "ENG",
    office: "del",
    mobile: "98999 12007",
    inactive: true,
  },
  {
    first: "Priya",
    last: "Sharma",
    title: "Head of Sales",
    dept: "SAL",
    office: "del",
    mobile: "98110 77341",
    work: "11 4710 2230",
    linkedin: "https://www.linkedin.com/in/priyasharma",
    head: true,
    bio: "Leads enterprise sales across North India and the Middle East.",
  },
  {
    first: "Aditya",
    last: "Bose",
    title: "Enterprise Account Executive",
    dept: "SAL",
    office: "del",
    mobile: "98734 50982",
    work: "11 4710 2231",
  },
  {
    first: "Neha",
    last: "Joshi",
    title: "Account Executive",
    dept: "SAL",
    office: "blr",
    mobile: "99459 66210",
    work: "80 4170 9931",
  },
  {
    first: "Siddharth",
    last: "Mehta",
    title: "Solutions Engineer",
    dept: "SAL",
    office: "blr",
    mobile: "97311 40057",
    linkedin: "https://www.linkedin.com/in/siddharthmehta",
  },
  {
    first: "Fatima",
    last: "Sheikh",
    title: "Director of Operations",
    dept: "OPS",
    office: "del",
    mobile: "98186 22903",
    work: "11 4710 2250",
    head: true,
  },
  {
    first: "Manish",
    last: "Chauhan",
    title: "Finance Manager",
    dept: "OPS",
    office: "del",
    mobile: "98711 63048",
    work: "11 4710 2251",
  },
  {
    first: "Lakshmi",
    last: "Pillai",
    title: "People Operations Partner",
    dept: "OPS",
    office: "blr",
    mobile: "99012 84516",
    personal: "lakshmi.pillai@outlook.com",
  },
]

/** Deterministic PRNG (mulberry32) so the 30-day scan history is stable across runs. */
function prng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const AVATAR_TONES = [
  "#E5E7EB",
  "#DBEAFE",
  "#E0E7FF",
  "#DCFCE7",
  "#FEF3C7",
  "#F3F4F6",
]

async function avatarFor(
  first: string,
  last: string,
  index: number
): Promise<string> {
  const initials = `${first[0]}${last[0]}`.toUpperCase()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
    <rect width="192" height="192" fill="${AVATAR_TONES[index % AVATAR_TONES.length]}"/>
    <text x="96" y="96" dy="0.35em" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="72" font-weight="600" fill="#1F2937">${initials}</text>
  </svg>`
  const jpeg = await sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer()
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`
}

async function companyLogo(): Promise<string> {
  // The Digital Fueled mark, centred on a white tile so it reads on any card.
  const mark = await sharp(
    path.join(process.cwd(), "public", "brand", "df-mark.png")
  )
    .resize(200, 200, { fit: "contain", background: "#FFFFFF00" })
    .toBuffer()
  const png = await sharp({
    create: { width: 256, height: 256, channels: 4, background: "#FFFFFF" },
  })
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toBuffer()
  return `data:image/png;base64,${png.toString("base64")}`
}

/**
 * Moves a database seeded by an earlier build (Meridian Systems) over to the
 * Digital Fueled demo without losing employees, QR tokens, card slugs or
 * scan history. Safe to run repeatedly; does nothing once migrated.
 */
async function migrateLegacyDemo() {
  const legacy = await prisma.company.findUnique({
    where: { slug: LEGACY.slug },
  })
  if (!legacy) return
  const current = await prisma.company.findUnique({
    where: { slug: COMPANY.slug },
  })
  if (current) return
  await prisma.company.update({
    where: { id: legacy.id },
    data: { slug: COMPANY.slug },
  })
  const employees = await prisma.employee.findMany({
    where: {
      companyId: legacy.id,
      workEmail: { endsWith: `@${LEGACY.emailDomain}` },
    },
    select: { id: true, workEmail: true },
  })
  for (const e of employees) {
    await prisma.employee.update({
      where: { id: e.id },
      data: {
        workEmail: e.workEmail.replace(
          `@${LEGACY.emailDomain}`,
          `@${EMAIL_DOMAIN}`
        ),
      },
    })
  }
  for (const u of DEMO_USERS) {
    const oldEmail = u.email.replace(/@.*/, `@${LEGACY.userDomain}`)
    const old = await prisma.user.findUnique({ where: { email: oldEmail } })
    const taken = await prisma.user.findUnique({ where: { email: u.email } })
    if (old && !taken)
      await prisma.user.update({
        where: { id: old.id },
        data: { email: u.email },
      })
  }
}

function emailFor(first: string, last: string) {
  return `${first}.${last}@${EMAIL_DOMAIN}`.toLowerCase()
}

export async function seed() {
  await migrateLegacyDemo()
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12)
  const users = []
  for (const u of DEMO_USERS) {
    users.push(
      await prisma.user.upsert({
        where: { email: u.email },
        create: { email: u.email, name: u.name, passwordHash },
        update: { name: u.name, passwordHash },
      })
    )
  }

  const logoData = await companyLogo()
  const company = await prisma.company.upsert({
    where: { slug: COMPANY.slug },
    create: {
      ...COMPANY,
      logoData,
      qrDefaults: { ...DEFAULT_QR, showLogo: false },
      cardFields: DEFAULT_CARD_FIELDS,
      onboardedAt: new Date(),
    },
    update: { ...COMPANY, logoData },
  })

  for (const [i, u] of DEMO_USERS.entries()) {
    await prisma.membership.upsert({
      where: {
        userId_companyId: { userId: users[i].id, companyId: company.id },
      },
      create: { userId: users[i].id, companyId: company.id, role: u.role },
      update: { role: u.role },
    })
  }

  const locationIds = new Map<string, string>()
  for (const loc of LOCATIONS) {
    const { key, ...data } = loc
    const existing = await prisma.officeLocation.findFirst({
      where: { companyId: company.id, name: loc.name },
    })
    const saved = existing
      ? await prisma.officeLocation.update({ where: { id: existing.id }, data })
      : await prisma.officeLocation.create({
          data: { ...data, companyId: company.id },
        })
    locationIds.set(key, saved.id)
  }

  const departmentIds = new Map<string, string>()
  for (const d of DEPARTMENTS) {
    const saved = await prisma.department.upsert({
      where: { companyId_code: { companyId: company.id, code: d.code } },
      create: {
        companyId: company.id,
        code: d.code,
        name: d.name,
        description: d.description,
      },
      update: { name: d.name, description: d.description, archivedAt: null },
    })
    departmentIds.set(d.code, saved.id)
  }

  const employeeIds: string[] = []
  for (const [i, e] of EMPLOYEES.entries()) {
    const workEmail = emailFor(e.first, e.last)
    const employeeCode = formatSequence("EMP", i + 1, 4)
    const data = {
      firstName: e.first,
      lastName: e.last,
      designation: e.title,
      departmentId: departmentIds.get(e.dept)!,
      officeLocationId: locationIds.get(e.office)!,
      personalEmail: e.personal ?? null,
      mobileCountryCode: "+91",
      mobileNumber: e.mobile,
      workCountryCode: e.work ? "+91" : null,
      workNumber: e.work ?? null,
      website: null,
      linkedinUrl: e.linkedin ?? null,
      xUrl: e.x ?? null,
      instagramUrl: e.instagram ?? null,
      facebookUrl: null,
      youtubeUrl: e.youtube ?? null,
      bio: e.bio ?? null,
      avatarData: await avatarFor(e.first, e.last, i),
      isActive: !e.inactive,
      deactivatedAt: e.inactive ? new Date(Date.now() - 6 * 86_400_000) : null,
    }
    const existing = await prisma.employee.findUnique({
      where: { companyId_workEmail: { companyId: company.id, workEmail } },
    })
    let id: string
    if (existing) {
      await prisma.employee.update({ where: { id: existing.id }, data })
      id = existing.id
    } else {
      const token = randomToken(10)
      const created = await prisma.employee.create({
        data: {
          ...data,
          companyId: company.id,
          workEmail,
          employeeCode,
          qrToken: token,
          cardSlug: cardSlugFor(e.first, e.last, token),
        },
      })
      id = created.id
    }
    employeeIds.push(id)
    if (e.head)
      await prisma.department.update({
        where: { id: data.departmentId },
        data: { headId: id },
      })
  }

  // Keep the sequence ahead of the highest seeded code so new hires get EMP-0016+.
  const seq = await prisma.numberSequence.findUnique({
    where: { companyId_key: { companyId: company.id, key: "employee" } },
  })
  if (!seq || seq.value < EMPLOYEES.length) {
    await prisma.numberSequence.upsert({
      where: { companyId_key: { companyId: company.id, key: "employee" } },
      create: {
        companyId: company.id,
        key: "employee",
        prefix: "EMP",
        padding: 4,
        value: EMPLOYEES.length,
      },
      update: { value: EMPLOYEES.length },
    })
  }

  // 90 days of scan events, rebuilt deterministically.
  await prisma.scanEvent.deleteMany({ where: { companyId: company.id } })
  const rand = prng(20261127)
  const devices: DeviceKind[] = [
    "IOS",
    "IOS",
    "IOS",
    "ANDROID",
    "ANDROID",
    "ANDROID",
    "ANDROID",
    "DESKTOP",
    "OTHER",
  ]
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const events: Array<{
    companyId: string
    employeeId: string
    kind: ScanKind
    channel: ScanChannel
    device: DeviceKind
    createdAt: Date
  }> = []
  for (let day = 89; day >= 0; day--) {
    const date = new Date(today.getTime() - day * 86_400_000)
    const weekday = date.getDay()
    const base = weekday === 0 || weekday === 6 ? 4 : 11
    const trend = Math.max(0, Math.round((89 - day) * 0.12) - 4)
    const views = base + trend + Math.floor(rand() * 8)
    for (let v = 0; v < views; v++) {
      const idx = Math.floor(Math.pow(rand(), 1.6) * EMPLOYEES.length)
      if (EMPLOYEES[idx].inactive && day < 6) continue
      const at = new Date(
        date.getTime() +
          (8 + rand() * 12) * 3_600_000 +
          Math.floor(rand() * 3_600_000)
      )
      if (at > new Date()) continue
      const roll = rand()
      const channel: ScanChannel =
        roll < 0.7 ? "QR" : roll < 0.84 ? "NFC" : "LINK"
      const device = devices[Math.floor(rand() * devices.length)]
      events.push({
        companyId: company.id,
        employeeId: employeeIds[idx],
        kind: "VIEW",
        channel,
        device,
        createdAt: at,
      })
      if (rand() < 0.46) {
        events.push({
          companyId: company.id,
          employeeId: employeeIds[idx],
          kind: "SAVE",
          channel,
          device,
          createdAt: new Date(
            at.getTime() + 20_000 + Math.floor(rand() * 90_000)
          ),
        })
      }
    }
  }
  await prisma.scanEvent.createMany({ data: events })

  const hasSeedAudit = await prisma.auditLog.findFirst({
    where: { companyId: company.id, action: "company.seeded" },
  })
  if (!hasSeedAudit) {
    await prisma.auditLog.create({
      data: {
        companyId: company.id,
        actorId: users[0].id,
        action: "company.seeded",
        entityType: "Company",
        entityId: company.id,
        metadata: {
          employees: EMPLOYEES.length,
          departments: DEPARTMENTS.length,
        },
      },
    })
  }

  return { company, employees: employeeIds.length, events: events.length }
}

const isDirectRun = process.argv[1] && /seed\.ts$/.test(process.argv[1])
if (isDirectRun) {
  seed()
    .then((r) => {
      console.log(
        `Seeded ${r.company.name} (/${r.company.slug}): ${r.employees} employees, ${DEPARTMENTS.length} departments, ${r.events} scan events.`
      )
      console.log(
        `Demo logins (password ${DEMO_PASSWORD}): ${DEMO_USERS.map((u) => `${u.email} [${u.role}]`).join(", ")}`
      )
    })
    .catch((error) => {
      console.error(error)
      process.exitCode = 1
    })
    .finally(() => prisma.$disconnect())
}

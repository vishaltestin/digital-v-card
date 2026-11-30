/**
 * Unit tests for the vCard 3.0 builder and QR rendering.
 *   npm run test:vcard
 */
import assert from "node:assert/strict"
import { describe, test } from "node:test"

import jsQR from "jsqr"
import sharp from "sharp"

import {
  assetBaseName,
  dynamicCardUrl,
  offlineVCard,
  downloadableVCard,
  qrPayload,
  type CardEmployee,
} from "@/lib/cards"
import { sanitizeCell, toCsv, parseCsvObjects } from "@/lib/csv"
import { svgToPng } from "@/lib/qr/png"
import {
  analyzeScannability,
  contrastRatio,
  createMatrix,
  QR_BYTE_CAPACITY,
  renderQrSvg,
} from "@/lib/qr/render"
import {
  buildVCard,
  composePhone,
  CRLF,
  escapeText,
  foldLine,
  octets,
  parseVCardLines,
  unfold,
  vcardFilename,
  type VCardContact,
} from "@/lib/vcard"
import { DEFAULT_CARD_FIELDS } from "@/lib/validation/company"

const contact: VCardContact = {
  firstName: "Ananya",
  lastName: "Iyer",
  organization: "Meridian Systems",
  department: "Engineering",
  title: "VP Engineering",
  mobilePhone: "+91 99001 23456",
  workPhone: "+91 80 4170 9910",
  workEmail: "ananya.iyer@meridian.example.com",
  website: "https://meridian.example.com",
  address: {
    street: "WeWork Galaxy, 43 Residency Road",
    city: "Bengaluru",
    region: "Karnataka",
    postalCode: "560025",
    country: "India",
  },
}

const employee: CardEmployee = {
  firstName: "Ananya",
  lastName: "Iyer",
  designation: "VP Engineering",
  workEmail: "ananya.iyer@meridian.example.com",
  personalEmail: "ananya@gmail.com",
  mobileCountryCode: "+91",
  mobileNumber: "99001 23456",
  workCountryCode: "+91",
  workNumber: "80 4170 9910",
  website: null,
  linkedinUrl: "https://www.linkedin.com/in/ananyaiyer",
  bio: "Leads platform; loves chess, coffee.",
  avatarData: null,
  cardSlug: "ananya-iyer-k3m9x2qa7p",
  department: { name: "Engineering" },
  officeLocation: {
    line1: "WeWork Galaxy, 43 Residency Road",
    line2: "Floor 4",
    city: "Bengaluru",
    region: "Karnataka",
    postalCode: "560025",
    country: "India",
  },
}
const company = {
  name: "Meridian Systems",
  website: "https://meridian.example.com",
  cardFields: DEFAULT_CARD_FIELDS,
}

async function decodePng(png: Buffer): Promise<string | null> {
  const { data, info } = await sharp(png)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const result = jsQR(
    new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
    info.width,
    info.height
  )
  return result?.data ?? null
}

describe("vCard 3.0 structure (RFC 2426)", () => {
  const card = buildVCard(contact)

  test("uses CRLF line endings everywhere, including the final line", () => {
    assert.ok(card.endsWith(`END:VCARD${CRLF}`))
    assert.equal(card.replace(/\r\n/g, "").includes("\n"), false, "no bare LF")
    assert.equal(card.replace(/\r\n/g, "").includes("\r"), false, "no bare CR")
  })

  test("begins with BEGIN:VCARD / VERSION:3.0", () => {
    const lines = card.split(CRLF)
    assert.equal(lines[0], "BEGIN:VCARD")
    assert.equal(lines[1], "VERSION:3.0")
  })

  test("N is Last;First;;; and FN is the display name", () => {
    assert.match(card, /\r\nN:Iyer;Ananya;;;\r\n/)
    assert.match(card, /\r\nFN:Ananya Iyer\r\n/)
  })

  test("ORG carries company and department as structured components", () => {
    assert.match(card, /\r\nORG:Meridian Systems;Engineering\r\n/)
    assert.match(card, /\r\nTITLE:VP Engineering\r\n/)
  })

  test("phones use TYPE=CELL,VOICE and TYPE=WORK,VOICE with E.164 numbers", () => {
    assert.match(card, /\r\nTEL;TYPE=CELL,VOICE:\+919900123456\r\n/)
    assert.match(card, /\r\nTEL;TYPE=WORK,VOICE:\+918041709910\r\n/)
  })

  test("email, url and work address use the iOS/Android-friendly types", () => {
    assert.match(
      card,
      /\r\nEMAIL;TYPE=WORK,INTERNET:ananya\.iyer@meridian\.example\.com\r\n/
    )
    assert.match(card, /\r\nURL:https:\/\/meridian\.example\.com\r\n/)
    const adr = parseVCardLines(card).find((l) => l.name === "ADR")
    assert.ok(adr)
    assert.deepEqual(adr.params, ["TYPE=WORK"])
    // PO box; extended; street; locality; region; postal; country
    assert.equal(
      adr.value,
      ";;WeWork Galaxy\\, 43 Residency Road;Bengaluru;Karnataka;560025;India"
    )
  })

  test("never includes PHOTO unless asked", () => {
    assert.equal(card.includes("PHOTO"), false)
    const withPhoto = buildVCard(
      { ...contact, photo: { type: "JPEG", base64: "QUJD".repeat(100) } },
      { includePhoto: true }
    )
    assert.match(
      unfold(withPhoto),
      /\r\nPHOTO;ENCODING=b;TYPE=JPEG:(QUJD)+\r\n/
    )
  })

  test("contains no unsupported or empty properties", () => {
    const minimal = buildVCard({ firstName: "Solo", lastName: "Person" })
    assert.equal(
      minimal,
      [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "N:Person;Solo;;;",
        "FN:Solo Person",
        "END:VCARD",
        "",
      ].join(CRLF)
    )
  })
})

describe("escaping and folding", () => {
  test("escapes backslash, comma, semicolon and newlines in TEXT values", () => {
    assert.equal(escapeText("a\\b"), "a\\\\b")
    assert.equal(escapeText("Sales, North; East"), "Sales\\, North\\; East")
    assert.equal(escapeText("line1\nline2\r\nline3"), "line1\\nline2\\nline3")
  })

  test("escapes each structured component independently", () => {
    const card = buildVCard({
      firstName: "Jean;Luc",
      lastName: "O'Neil, Jr.",
      organization: "R&D; Labs",
      department: "A,B",
    })
    assert.match(card, /\r\nN:O'Neil\\, Jr\.;Jean\\;Luc;;;\r\n/)
    assert.match(card, /\r\nORG:R&D\\; Labs;A\\,B\r\n/)
  })

  test("strips CR/LF from raw values so a field cannot inject properties", () => {
    const card = buildVCard({
      firstName: "X",
      lastName: "Y",
      workEmail: "x@y.com\r\nTEL:123",
    })
    const names = parseVCardLines(card).map((l) => l.name)
    assert.equal(names.filter((n) => n === "TEL").length, 0)
  })

  test("folds lines at 75 octets without splitting multi-byte characters", () => {
    const long = `NOTE:${"नमस्ते दुनिया ".repeat(12)}`
    const folded = foldLine(long)
    for (const physical of folded.split(CRLF))
      assert.ok(octets(physical) <= 75, `line too long: ${octets(physical)}`)
    assert.equal(unfold(folded), long)
    assert.equal(folded.includes("\uFFFD"), false)
  })

  test("phone composition handles country codes and leading zeros", () => {
    assert.equal(composePhone("+91", "098100 12345"), "+919810012345")
    assert.equal(composePhone("+1", "(415) 555-0100"), "+14155550100")
    assert.equal(composePhone(null, "+44 20 7946 0958"), "+442079460958")
    assert.equal(composePhone("+91", "  "), null)
  })

  test("vcf filenames are ASCII first-last.vcf", () => {
    assert.equal(vcardFilename("Zoë", "Ångström"), "zoe-angstrom.vcf")
    assert.equal(vcardFilename("Ananya", "Iyer"), "ananya-iyer.vcf")
  })
})

describe("card payloads", () => {
  test("offline QR payload excludes PHOTO and NOTE but keeps core fields", () => {
    const payload = offlineVCard(
      { ...employee, avatarData: "data:image/png;base64,QUJD" },
      company
    )
    assert.equal(payload.includes("PHOTO"), false)
    assert.equal(payload.includes("NOTE"), false)
    for (const prop of [
      "N:",
      "FN:",
      "ORG:",
      "TITLE:",
      "TEL;TYPE=CELL,VOICE:",
      "TEL;TYPE=WORK,VOICE:",
      "EMAIL;TYPE=WORK,INTERNET:",
      "ADR;TYPE=WORK:",
    ]) {
      assert.ok(payload.includes(`\r\n${prop}`), `missing ${prop}`)
    }
  })

  test("downloadable .vcf embeds the avatar photo when enabled", () => {
    const vcf = downloadableVCard(
      { ...employee, avatarData: "data:image/jpeg;base64,/9j/AAAA" },
      company
    )
    assert.match(unfold(vcf), /\r\nPHOTO;ENCODING=b;TYPE=JPEG:\/9j\/AAAA\r\n/)
  })

  test("card field toggles remove optional properties", () => {
    const payload = offlineVCard(employee, {
      ...company,
      cardFields: {
        ...DEFAULT_CARD_FIELDS,
        workPhone: false,
        address: false,
        website: false,
        linkedin: false,
        personalEmail: false,
      },
    })
    assert.equal(payload.includes("TYPE=WORK,VOICE"), false)
    assert.equal(payload.includes("ADR"), false)
    assert.equal(payload.includes("URL"), false)
  })

  test("dynamic mode encodes the short card URL", () => {
    const url = qrPayload(
      employee,
      company,
      "DYNAMIC",
      "https://cards.example.com/"
    )
    assert.equal(
      url,
      "https://cards.example.com/c/ananya-iyer-k3m9x2qa7p?src=qr"
    )
    assert.equal(
      dynamicCardUrl("https://x.dev", "a-b"),
      "https://x.dev/c/a-b?src=qr"
    )
  })

  test("asset names follow Department_EmployeeCode_Name", () => {
    assert.equal(
      assetBaseName({
        firstName: "Meera",
        lastName: "Kapoor",
        employeeCode: "EMP-0007",
        department: { name: "Engineering" },
      }),
      "Engineering_EMP-0007_Meera-Kapoor"
    )
  })
})

describe("QR payload size bounds", () => {
  test("a typical offline vCard fits comfortably at level H", () => {
    const payload = offlineVCard(employee, company)
    const bytes = octets(payload)
    assert.ok(bytes < 500, `payload ${bytes} bytes`)
    const matrix = createMatrix(payload, "H")
    assert.ok(matrix.version <= 22, `version ${matrix.version}`)
  })

  test("dynamic URLs produce tiny symbols", () => {
    const matrix = createMatrix(
      qrPayload(employee, company, "DYNAMIC", "https://cards.example.com"),
      "H"
    )
    assert.ok(matrix.version <= 6, `version ${matrix.version}`)
  })

  test("payloads above level capacity are rejected with a clear error", () => {
    assert.throws(
      () => createMatrix("x".repeat(QR_BYTE_CAPACITY.H + 1), "H"),
      /above the 1273-byte limit/
    )
  })
})

describe("SVG and PNG generation", () => {
  const payload = offlineVCard(employee, company)

  test("SVG is a self-contained vector with the requested colours", () => {
    const svg = renderQrSvg(payload, {
      fgColor: "#111111",
      bgColor: "#FFFFFF",
      size: 1024,
    })
    assert.match(svg, /^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
    assert.match(svg, /width="1024"/)
    assert.ok(svg.includes("#111111") && svg.includes("#FFFFFF"))
    assert.equal(/<script/i.test(svg), false)
  })

  test("a logo forces error correction level H", () => {
    const logo = "data:image/png;base64,iVBORw0KGgo="
    const report = analyzeScannability(payload, { logoDataUrl: logo })
    assert.equal(report.errorCorrection, "H")
    assert.ok(renderQrSvg(payload, { logoDataUrl: logo }).includes(logo))
  })

  test("PNG export is ≥1024px and decodes back to the exact vCard", async () => {
    const png = await svgToPng(renderQrSvg(payload, { size: 1024 }), 1024)
    const meta = await sharp(png).metadata()
    assert.equal(meta.format, "png")
    assert.equal(meta.width, 1024)
    assert.equal(meta.height, 1024)
    assert.equal(await decodePng(png), payload)
  })

  test("PNG with a centre logo badge still decodes", async () => {
    const logoPng = await sharp({
      create: { width: 64, height: 64, channels: 3, background: "#2563EB" },
    })
      .png()
      .toBuffer()
    const logo = `data:image/png;base64,${logoPng.toString("base64")}`
    const png = await svgToPng(
      renderQrSvg(payload, { size: 1024, logoDataUrl: logo }),
      1024
    )
    assert.equal(await decodePng(png), payload)
  })

  test("scannability flags low contrast and passes the default palette", () => {
    assert.ok(contrastRatio("#000000", "#FFFFFF") > 20)
    const good = analyzeScannability(payload, {
      fgColor: "#111111",
      bgColor: "#FFFFFF",
    })
    assert.notEqual(good.verdict, "poor")
    const bad = analyzeScannability(payload, {
      fgColor: "#BBBBBB",
      bgColor: "#FFFFFF",
    })
    assert.ok(bad.score < good.score)
    assert.ok(bad.checks.some((c) => c.status === "fail"))
  })
})

describe("CSV safety", () => {
  test("formula-leading cells are neutralised on export", () => {
    assert.equal(sanitizeCell('=HYPERLINK("x")'), '\'=HYPERLINK("x")')
    assert.equal(sanitizeCell("+91 98100"), "'+91 98100")
    assert.equal(sanitizeCell("@cmd"), "'@cmd")
    assert.equal(sanitizeCell("plain"), "plain")
  })

  test("toCsv quotes delimiters and round-trips through the parser", () => {
    const csv = toCsv(["a", "b"], [["x, y", 'say "hi"\nthere']])
    const parsed = parseCsvObjects(csv)
    assert.deepEqual(parsed.headers, ["a", "b"])
    assert.equal(parsed.records[0].a, "x, y")
    assert.equal(parsed.records[0].b, 'say "hi"\nthere')
  })
})

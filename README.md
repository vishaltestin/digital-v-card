# Cardline: Employee Portal & Native Contact QR

Multi-tenant SaaS for managing a company's employee directory. It gives every employee a QR code that opens the **native Add Contact** screen on iOS and Android.

- **Instant vCard QR** (default): an RFC 2426 vCard 3.0 is encoded straight into the code. It works offline, with no server round-trip and no tracking.
- **Dynamic Card QR**: a short `/c/<slug>` link opens a mobile card page. The page has Save contact (a `.vcf` with an embedded photo), Call, Email and WhatsApp buttons, and records scans and saves. Deactivating the employee disables the card immediately (HTTP 410).

## Stack

Next.js 16 App Router (`proxy.ts`), React 19 with React Compiler lint rules, Tailwind v4, shadcn/ui (radix-nova), Auth.js v5 (credentials, JWT), Prisma 7 with the MariaDB driver adapter (MySQL / MariaDB), react-hook-form + zod 4, @tanstack/react-table v8, recharts, `qrcode` + `sharp`, JSZip, Nodemailer.

## Quick start

```bash
cp .env.example .env            # set DATABASE_URL, TEST_DATABASE_URL, AUTH_SECRET, APP_URL
npm install                     # runs prisma generate
npm run db:push                 # create tables
npm run db:seed                 # demo company (idempotent)
npm run dev
```

Demo logins use the password `Cardline2026!`:

| Email                  | Role          |
| ---------------------- | ------------- |
| `admin@meridian.demo`  | Company Admin |
| `hr@meridian.demo`     | HR Manager    |
| `viewer@meridian.demo` | Viewer        |

Set `APP_URL` to your public origin. Dynamic Card QR codes encode `APP_URL/c/<slug>`, so a phone has to be able to reach that address.

## Scripts

| Script                                                  | What it does                                                                                                                      |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `db:generate` / `db:validate` / `db:push` / `db:seed` / `db:studio` / `db:reset` | Prisma CLI, always with `--config prisma7.config.ts`                                                                              |
| `typecheck`, `lint`                                     | `tsc --noEmit`, `eslint` (flat config)                                                                                            |
| `test:vcard`                                            | Unit tests: CRLF, escaping, folding, iOS/Android field structure, payload size bounds, SVG/PNG generation (PNG decoded back with jsQR) |
| `test:portal`                                           | DB integration tests on `TEST_DATABASE_URL`: tenant isolation, RBAC, department/employee CRUD, sequences, deactivated-card blocking, `.vcf` headers, rate limiting, CSV validation/import, invitations |
| `test:e2e`                                              | Boots `next start` on the production build and drives the full HTTP surface                                                       |
| `verify`                                                | generate, validate, typecheck, lint, unit + integration tests, build, e2e                                                         |

## Map

- `app/onboarding`: multi-step company setup (identity, brand, office and contact).
- `app/dashboard`:
  - overview: metric strip, 30-day trend, headcount chart.
  - `departments`, `employees` (+ `[id]` QR studio).
  - `qr`: bulk ZIP and print center.
  - `settings`: branding, offices, QR template and card fields, team.
  - `audit`.
- `app/print/badges`: A4 sheets of ID badges (54×86 mm) or business cards (85×55 mm).
- `app/c/[slug]`: public card. `app/api/cards/[slug]/vcard.vcf`: Save Contact endpoint.
- `app/api/qr/*`: PNG/SVG per employee, plus bulk ZIP named `Department_EmployeeCode_Name.ext`.
- `lib/vcard.ts`: vCard 3.0 builder. `lib/qr/*`: renderer, scannability analysis, PNG rasteriser.
- `lib/services/*`: tenant-scoped domain services. Every mutation takes an `ActorContext`, checks RBAC and writes an `AuditLog` entry.

## Roles

| Permission                                  | Admin | HR Manager | Viewer |
| ------------------------------------------- | :---: | :--------: | :----: |
| View workspace, download QR assets          |   ✓   |     ✓      |   ✓    |
| Departments, employees, CSV import/export   |   ✓   |     ✓      |        |
| Branding, offices, QR template, team        |   ✓   |            |        |
| Audit log                                   |   ✓   |            |        |

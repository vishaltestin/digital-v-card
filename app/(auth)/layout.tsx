import { BRAND, BrandLogo } from "@/components/brand"
import { renderQrSvg } from "@/lib/qr/render"
import { buildVCard } from "@/lib/vcard"

const sample = {
  firstName: "Ananya",
  lastName: "Iyer",
  organization: "Meridian Systems",
  department: "Engineering",
  title: "Engineering Manager",
  mobilePhone: "+919820011223",
  workEmail: "ananya.iyer@meridian.demo",
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const vcard = buildVCard(sample)
  const qr = renderQrSvg(vcard, { size: 180, fgColor: "#0F172A" })

  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_1fr]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <BrandLogo />
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} {BRAND.name}. Sessions are rate limited
          and every change is audit logged.
        </p>
      </div>
      <aside className="bg-hairline-grid hidden border-l bg-subtle lg:flex lg:flex-col lg:justify-center lg:p-12">
        <div className="mx-auto w-full max-w-md">
          <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
            What your team gets
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.025em]">
            One badge, one scan, a saved contact.
          </h2>

          <div className="mt-8 overflow-hidden rounded-lg border bg-card">
            <div className="flex items-center justify-between border-b px-4 py-2.5">
              <span className="text-[13px] font-medium">Meridian Systems</span>
              <span className="font-mono text-[11px] text-muted-foreground">
                EMP-0003
              </span>
            </div>
            <div className="grid grid-cols-[auto_1fr] divide-x">
              <div
                className="size-36 bg-white p-2 [&_svg]:h-full [&_svg]:w-full"
                role="img"
                aria-label="Sample Instant vCard QR code"
                dangerouslySetInnerHTML={{ __html: qr }}
              />
              <dl className="divide-y text-[13px]">
                {[
                  ["Name", "Ananya Iyer"],
                  ["Title", sample.title],
                  ["Mobile", "+91 98200 11223"],
                  ["Email", sample.workEmail],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="grid grid-cols-[3.5rem_1fr] px-3 py-2"
                  >
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="truncate">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-3 divide-x border-y">
            {[
              ["vCard fields", "12"],
              ["QR modes", "2"],
              ["Roles", "3"],
            ].map(([k, v]) => (
              <div key={k} className="px-4 py-3 first:pl-0">
                <dt className="text-2xs tracking-[0.06em] text-muted-foreground uppercase">
                  {k}
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            The code above is a real Instant vCard. Scan it with a phone camera
            to see the native Add Contact sheet.
          </p>
        </div>
      </aside>
    </div>
  )
}

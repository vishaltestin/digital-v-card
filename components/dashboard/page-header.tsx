import Link from "next/link"
import { ChevronLeftIcon } from "lucide-react"

export type Crumb = { label: string; href?: string }

/**
 * Page title row. The full breadcrumb trail lives in the sticky top bar; on
 * nested pages the parent crumb is repeated here as a back link.
 */
export function PageHeader({
  crumbs,
  title,
  description,
  actions,
}: {
  crumbs: Crumb[]
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
}) {
  const parent = crumbs.length > 2 ? crumbs[crumbs.length - 2] : null
  return (
    <div className="flex flex-col gap-3 border-b px-4 py-4 sm:px-6 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {parent?.href ? (
          <Link
            href={parent.href}
            className="mb-1 -ml-1 inline-flex items-center gap-0.5 rounded px-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ChevronLeftIcon className="size-3.5" />
            {parent.label}
          </Link>
        ) : null}
        <h1 className="truncate text-xl font-semibold tracking-[-0.025em]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-[13px] text-ink-2">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  )
}

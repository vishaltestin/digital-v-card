export function AuthHeading({
  title,
  subtitle,
}: {
  title: string
  subtitle: string
}) {
  return (
    <div className="text-center">
      <h1 className="text-[2.25rem] leading-tight font-bold tracking-[-0.035em] sm:text-[2.5rem]">
        {title}
      </h1>
      <p className="mt-1.5 text-[15px] text-ink-2">{subtitle}</p>
    </div>
  )
}

export const AUTH_LINK =
  "font-semibold text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"

import Link from "next/link"

export default function CardNotFound() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-subtle px-6">
      <div className="w-full max-w-sm rounded-lg border bg-background p-8 text-center">
        <p className="font-mono text-xs text-muted-foreground">404</p>
        <h1 className="mt-2 text-lg font-semibold">Card not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This QR code doesn&apos;t point to a valid contact card. It may have
          been replaced with a new one.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block text-sm underline underline-offset-4"
        >
          Go to Digital Fueled
        </Link>
      </div>
    </main>
  )
}

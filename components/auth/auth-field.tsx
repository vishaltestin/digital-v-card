"use client"

import { useState } from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"

import { FormLabel } from "@/components/ui/form"
import { cn } from "@/lib/utils"

/**
 * Filled auth input shell: a tinted tile with a tiny label sitting above the
 * value. Wrap a <FormControl> containing <AuthInput /> or <PasswordInput />.
 */
export function AuthField({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "relative rounded-lg bg-[#f3f5f9] px-4 pt-2.5 pb-2 ring-1 ring-transparent transition-shadow ring-inset focus-within:bg-[#eef2f8] focus-within:ring-2 focus-within:ring-ring has-[[aria-invalid=true]]:ring-destructive/70 dark:bg-white/[0.06] dark:focus-within:bg-white/[0.08]",
        className
      )}
    >
      <FormLabel className="text-[11px] leading-4 font-normal text-muted-foreground data-[error=true]:text-destructive">
        {label}
      </FormLabel>
      {children}
    </div>
  )
}

const INPUT =
  "block h-6 w-full min-w-0 bg-transparent p-0 text-[15px] text-foreground outline-none placeholder:text-muted-foreground/60 disabled:cursor-not-allowed disabled:opacity-60"

export function AuthInput({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return <input className={cn(INPUT, className)} {...props} />
}

/**
 * Password input with an eye toggle (positioned against the AuthField shell).
 * Props injected by <FormControl> (id, aria-*) are spread onto the <input>.
 */
export function PasswordInput({
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false)
  return (
    <>
      <input
        type={visible ? "text" : "password"}
        className={cn(INPUT, "pr-10", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute top-1/2 right-2.5 grid size-8 shrink-0 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {visible ? (
          <EyeOffIcon className="size-[18px]" />
        ) : (
          <EyeIcon className="size-[18px]" />
        )}
      </button>
    </>
  )
}

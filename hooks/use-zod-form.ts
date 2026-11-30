"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, type FieldValues, type UseFormProps } from "react-hook-form"
import type { z } from "zod"

/**
 * `useForm` pre-wired with a Zod schema. Input/output types are inferred from
 * the schema, so transforms (e.g. coerce/trim) flow through to `handleSubmit`.
 */
export function useZodForm<TSchema extends z.ZodType<FieldValues, FieldValues>>(
  schema: TSchema,
  props?: Omit<
    UseFormProps<z.input<TSchema>, unknown, z.output<TSchema>>,
    "resolver"
  >
) {
  return useForm<z.input<TSchema>, unknown, z.output<TSchema>>({
    mode: "onTouched",
    ...props,
    resolver: zodResolver(schema),
  })
}

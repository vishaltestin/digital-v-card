import { z } from "zod"

import { ROLES } from "@/lib/rbac"

export const signInSchema = z.object({
  email: z.email("Enter a valid email").max(191),
  password: z.string().min(1, "Password is required").max(200),
})
export type SignInInput = z.input<typeof signInSchema>

export const passwordSchema = z
  .string()
  .min(10, "At least 10 characters")
  .max(200)
  .regex(/[A-Za-z]/, "Include a letter")
  .regex(/\d/, "Include a number")

export const signUpSchema = z.object({
  name: z.string().trim().min(2, "Your name is required").max(120),
  email: z.email("Enter a valid work email").max(191),
  password: passwordSchema,
})
export type SignUpInput = z.input<typeof signUpSchema>

export const inviteSchema = z.object({
  email: z.email("Enter a valid email").max(191),
  role: z.enum(ROLES),
})
export type InviteInput = z.input<typeof inviteSchema>

export const acceptInviteSchema = z.object({
  name: z.string().trim().min(2, "Your name is required").max(120),
  password: passwordSchema,
})
export type AcceptInviteInput = z.input<typeof acceptInviteSchema>

import bcrypt from "bcryptjs"
import NextAuth, { CredentialsSignin } from "next-auth"
import Credentials from "next-auth/providers/credentials"

import { writeAudit } from "@/lib/audit"
import { prisma } from "@/lib/db"
import { clientIp, rateLimit } from "@/lib/rate-limit"
import { signInSchema } from "@/lib/validation/auth"

class RateLimitedSignin extends CredentialsSignin {
  code = "rate_limited"
}

class InvalidCredentials extends CredentialsSignin {
  code = "invalid_credentials"
}

// Unknown emails still pay for a bcrypt comparison so timing does not leak account existence.
let dummyHash: string | null = null
function getDummyHash() {
  dummyHash ??= bcrypt.hashSync("cardline-timing-equaliser", 12)
  return dummyHash
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/sign-in" },
  providers: [
    Credentials({
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(raw, request) {
        const parsed = signInSchema.safeParse(raw)
        if (!parsed.success) throw new InvalidCredentials()
        const email = parsed.data.email.toLowerCase()
        const ip = clientIp(request.headers)
        const [byIp, byEmail] = await Promise.all([
          rateLimit(`signin:ip:${ip}`, 30, 15 * 60),
          rateLimit(`signin:email:${email}`, 10, 15 * 60),
        ])
        if (!byIp.ok || !byEmail.ok) throw new RateLimitedSignin()

        const user = await prisma.user.findUnique({ where: { email } })
        const valid = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? getDummyHash())
        if (!user || !valid) throw new InvalidCredentials()

        await writeAudit({ actorId: user.id, action: "auth.signed_in", entityType: "User", entityId: user.id, ip })
        return { id: user.id, name: user.name, email: user.email }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.uid = user.id
      return token
    },
    session({ session, token }) {
      if (token.uid && session.user) session.user.id = token.uid as string
      return session
    },
  },
})

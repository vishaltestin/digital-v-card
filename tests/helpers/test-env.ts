/**
 * Must be the FIRST import of any DB test: points `@/lib/db` at the disposable
 * test database before the Prisma client is constructed, then syncs the schema.
 */
import "dotenv/config"

import { execFileSync } from "node:child_process"

const url = process.env.TEST_DATABASE_URL
export const hasTestDb = Boolean(url)

if (url) {
  const name = new URL(url).pathname.replace(/^\//, "")
  if (!/test/i.test(name)) {
    throw new Error(
      `Refusing to run destructive tests against "${name}": TEST_DATABASE_URL must point to a *test* database.`
    )
  }
  process.env.DATABASE_URL = url
  Object.assign(process.env, { NODE_ENV: "test" })
  execFileSync(
    "npx",
    [
      "prisma",
      "db",
      "push",
      "--config",
      "prisma7.config.ts",
      "--accept-data-loss",
    ],
    {
      env: { ...process.env, DATABASE_URL: url },
      stdio: "pipe",
    }
  )
}

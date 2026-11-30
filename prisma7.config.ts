// Prisma 7 CLI configuration. Pass `--config prisma7.config.ts` to every CLI call
// (the npm `db:*` scripts already do this).
import "dotenv/config"
import { defineConfig } from "prisma/config"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
})

import { defineConfig } from "prisma/config";
import { urlMigraciones } from "./src/lib/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migraciones: conexión directa o "session pooler" (DIRECT_URL / POSTGRES_URL_NON_POOLING).
    // La app usa DATABASE_URL / POSTGRES_PRISMA_URL (en Supabase, el "transaction pooler").
    url: urlMigraciones() ?? "",
  },
});

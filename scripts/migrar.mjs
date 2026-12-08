// Aplica las migraciones de la base de datos al publicar en Vercel, pero solo en producción.
// Las versiones de vista previa (ramas y PR) suelen compartir la base de datos de producción:
// si migraran, cambiarían la base de la app real antes de fusionar el cambio.
import { execSync } from "node:child_process";

const entorno = process.env.VERCEL_ENV;
if (entorno && entorno !== "production") {
  console.log(`Vista previa (${entorno}): no se aplican migraciones a la base de datos.`);
} else {
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
  // Mantener cerrada la API pública de Supabase también en las tablas nuevas.
  // Si falla, solo avisa: no debe impedir publicar la app.
  try {
    execSync("npx prisma db execute --file scripts/cerrar-api-publica.sql", { stdio: "inherit" });
  } catch {
    console.warn("Aviso: no se pudo cerrar la API pública de Supabase (scripts/cerrar-api-publica.sql).");
  }
}

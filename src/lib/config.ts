/**
 * Configuración desde variables de entorno, con alternativas para la integración
 * Supabase de Vercel (que crea POSTGRES_URL, SUPABASE_URL, etc. automáticamente).
 * Misma forma que en Portea (gestion-transportes).
 */

/** Con sslmode=require, node-postgres verifica el certificado como verify-full y falla con la CA de Supabase;
 *  uselibpqcompat aplica la semántica de libpq (conexión cifrada), igual que psql. */
export function normalizarUrlPg(url: string | undefined) {
  if (!url) return url;
  try {
    const u = new URL(url);
    if (u.searchParams.get("sslmode") === "require" && !u.searchParams.has("uselibpqcompat")) {
      u.searchParams.set("uselibpqcompat", "true");
    }
    u.searchParams.delete("supa");
    return u.toString();
  } catch {
    return url;
  }
}

export function urlBaseDatos() {
  return normalizarUrlPg(process.env.DATABASE_URL ?? process.env.POSTGRES_PRISMA_URL ?? process.env.POSTGRES_URL);
}

export function urlMigraciones() {
  return normalizarUrlPg(process.env.DIRECT_URL ?? process.env.POSTGRES_URL_NON_POOLING ?? urlBaseDatos());
}

export function secretoSesion() {
  return process.env.SESSION_SECRET ?? process.env.SUPABASE_JWT_SECRET;
}

export function urlApp() {
  const propia = process.env.APP_URL;
  if (propia) return propia.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

/**
 * Clave gratuita de openrouteservice.org (OPENROUTESERVICE_API_KEY), la misma que usa Portea,
 * para situar las piscinas en el mapa a partir de la dirección. Sin clave se usa Nominatim (OpenStreetMap).
 */
export function claveMapas() {
  return process.env.OPENROUTESERVICE_API_KEY?.trim() || null;
}

/**
 * Empresa propia, dueña de la plataforma (PLATAFORMA_EMPRESA_ID, por defecto la 1): sin límite de prueba
 * y la única que ve la lista de empresas clientes.
 */
export function empresaPlataforma() {
  const n = Number(process.env.PLATAFORMA_EMPRESA_ID ?? 1);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

/**
 * Alta de empresas nuevas desde /alta (ALTA_EMPRESAS=1). Cerrada por defecto: se abre cuando estén listos
 * el precio definitivo, las condiciones de uso y el contrato de encargado del tratamiento.
 */
export function altasAbiertas() {
  return process.env.ALTA_EMPRESAS === "1";
}

/** Supabase Storage (fotos de las visitas, firmas y PDF). Sin estas variables se guarda en disco (STORAGE_DIR), para desarrollo. */
export function supabaseConfig() {
  const url = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL)?.replace(/\/$/, "");
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) return null;
  return { url, clave, bucket: process.env.SUPABASE_BUCKET ?? "piscinas" };
}

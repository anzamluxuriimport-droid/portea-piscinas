import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { supabaseConfig } from "./config";

/**
 * Almacenamiento de ficheros (fotos de las visitas, firmas, PDF del libro de registro y facturas).
 * - Con SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY: Supabase Storage, bucket privado (por defecto "piscinas").
 * - Sin ellas: disco local en STORAGE_DIR (desarrollo).
 * Los documentos nunca se sobrescriben.
 */

const supabase = supabaseConfig;

export function claveValida(clave: string) {
  return /^[a-z0-9]+(\/[A-Za-z0-9._-]+)+$/.test(clave) && !clave.includes("..");
}

function comprobar(clave: string) {
  if (!claveValida(clave)) throw new Error("Ruta de almacenamiento no válida");
}

function rutaLocal(clave: string) {
  const raiz = path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR ?? "./storage");
  return path.join(raiz, clave);
}

let bucketListo = false;

/** Crea el bucket privado la primera vez (si ya existe, Supabase responde con error y se ignora). */
async function asegurarBucket(s: NonNullable<ReturnType<typeof supabase>>) {
  if (bucketListo) return;
  await fetch(`${s.url}/storage/v1/bucket`, {
    method: "POST",
    headers: { Authorization: `Bearer ${s.clave}`, apikey: s.clave, "Content-Type": "application/json" },
    body: JSON.stringify({ id: s.bucket, name: s.bucket, public: false }),
  }).catch(() => undefined);
  bucketListo = true;
}

export async function guardar(clave: string, datos: Uint8Array, tipo = "application/pdf") {
  comprobar(clave);
  const s = supabase();
  if (s) {
    await asegurarBucket(s);
    const res = await fetch(`${s.url}/storage/v1/object/${s.bucket}/${clave}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${s.clave}`,
        apikey: s.clave,
        "Content-Type": tipo,
        "x-upsert": "false",
      },
      body: Buffer.from(datos),
    });
    if (!res.ok) throw new Error(`No se pudo guardar el documento (${res.status}): ${await res.text()}`);
    return;
  }
  const p = rutaLocal(clave);
  await mkdir(/*turbopackIgnore: true*/ path.dirname(p), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ p, datos, { flag: "wx" });
}

export async function leer(clave: string): Promise<Uint8Array> {
  comprobar(clave);
  const s = supabase();
  if (s) {
    const res = await fetch(`${s.url}/storage/v1/object/${s.bucket}/${clave}`, {
      headers: { Authorization: `Bearer ${s.clave}`, apikey: s.clave },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`No se pudo leer el documento (${res.status})`);
    return new Uint8Array(await res.arrayBuffer());
  }
  return readFile(/*turbopackIgnore: true*/ rutaLocal(clave));
}

/** Borra un fichero. Solo para lo que no es un registro (fotos del equipo de la piscina); partes, firmas y facturas no se borran. */
export async function borrar(clave: string) {
  comprobar(clave);
  if (!clave.startsWith("equipos/")) throw new Error("Este documento no se puede borrar");
  const s = supabase();
  if (s) {
    const res = await fetch(`${s.url}/storage/v1/object/${s.bucket}/${clave}`, { method: "DELETE", headers: { Authorization: `Bearer ${s.clave}`, apikey: s.clave } });
    if (!res.ok && res.status !== 404) throw new Error(`No se pudo borrar el documento (${res.status})`);
    return;
  }
  await rm(/*turbopackIgnore: true*/ rutaLocal(clave), { force: true });
}

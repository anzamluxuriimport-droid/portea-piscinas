import "server-only";
import { randomBytes } from "node:crypto";
import { guardar } from "@/lib/storage";

export class ErrorFoto extends Error {}

const TIPOS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 4 * 1024 * 1024;
/** Fotos por visita (antes + después). El móvil las reduce: unas 300 KB cada una. */
export const MAX_FOTOS = 8;

const id = () => randomBytes(12).toString("hex");

/** Guarda una foto de la visita y devuelve su ruta en el almacenamiento. */
export async function guardarFotoVisita(empresaId: number, archivo: File) {
  const ext = TIPOS[archivo.type];
  if (!ext) throw new ErrorFoto("Las fotos deben ser JPG, PNG o WEBP");
  if (archivo.size > MAX) throw new ErrorFoto("Una foto pasa de 4 MB");
  const ruta = `visitas/e${empresaId}/${new Date().getFullYear()}/${id()}.${ext}`;
  await guardar(ruta, new Uint8Array(await archivo.arrayBuffer()), archivo.type);
  return { ruta, tipo: archivo.type };
}

/** Fotos del equipo de una piscina (depuradora, filtro, bomba…). */
export const MAX_FOTOS_EQUIPO = 12;

export async function guardarFotoEquipo(empresaId: number, archivo: File) {
  const ext = TIPOS[archivo.type];
  if (!ext) throw new ErrorFoto("Las fotos deben ser JPG, PNG o WEBP");
  if (archivo.size > MAX) throw new ErrorFoto("Una foto pasa de 4 MB");
  const ruta = `equipos/e${empresaId}/${id()}.${ext}`;
  await guardar(ruta, new Uint8Array(await archivo.arrayBuffer()), archivo.type);
  return { ruta, tipo: archivo.type };
}

/** Firma del cliente dibujada en el móvil (data URL PNG). */
export async function guardarFirma(empresaId: number, dataUrl: string) {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) throw new ErrorFoto("Firma no válida");
  const datos = Buffer.from(m[1], "base64");
  if (datos.length > 500_000) throw new ErrorFoto("Firma demasiado grande");
  const ruta = `firmas/e${empresaId}/${new Date().getFullYear()}/${id()}.png`;
  await guardar(ruta, new Uint8Array(datos), "image/png");
  return ruta;
}

/** Ficheros reales (no vacíos) de un campo de formulario con varias fotos. */
export function archivos(fd: FormData, campo: string): File[] {
  return fd.getAll(campo).filter((f): f is File => typeof f !== "string" && f.size > 0);
}

export const tokenPublico = () => randomBytes(18).toString("base64url");

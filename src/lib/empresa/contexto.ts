import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { secretoSesion } from "@/lib/config";
import { ErrorEmpresa } from "./alcance";

export const COOKIE_SESION = "sesion_piscinas";

const forzada = new AsyncLocalStorage<number>();

/**
 * Ejecuta `fn` con la empresa indicada, sin sesión (tareas programadas, alta de una empresa nueva, datos de ejemplo).
 * Dentro, todas las consultas quedan limitadas a esa empresa.
 */
export function conEmpresa<T>(empresaId: number, fn: () => Promise<T>): Promise<T> {
  if (!Number.isInteger(empresaId) || empresaId < 1) throw new ErrorEmpresa("Empresa no válida");
  // se espera dentro: las consultas de Prisma no se lanzan hasta que alguien hace await
  return forzada.run(empresaId, async () => await fn());
}

export function secreto() {
  const s = secretoSesion();
  if (!s || s.length < 32) throw new Error("SESSION_SECRET debe tener al menos 32 caracteres");
  return new TextEncoder().encode(s);
}

/** Empresa que figura en un token de sesión ya verificado. */
export function empresaDelToken(payload: Record<string, unknown>) {
  const e = payload.emp;
  if (typeof e === "number" && Number.isInteger(e) && e >= 1) return e;
  throw new ErrorEmpresa("Sesión no válida");
}

const porToken = new Map<string, { empresaId: number; hasta: number }>();

/** Empresa de quien hace la consulta: la forzada con conEmpresa o, si no, la de su sesión. */
export async function empresaActual(): Promise<number> {
  const f = forzada.getStore();
  if (f !== undefined) return f;
  let token: string | undefined;
  try {
    token = (await cookies()).get(COOKIE_SESION)?.value;
  } catch {
    throw new ErrorEmpresa("Consulta sin empresa: fuera de una petición hay que usar conEmpresa()");
  }
  if (!token) throw new ErrorEmpresa("Consulta sin empresa: no hay sesión");
  const guardada = porToken.get(token);
  if (guardada && guardada.hasta > Date.now()) return guardada.empresaId;
  let payload;
  try {
    ({ payload } = await jwtVerify(token, secreto(), { algorithms: ["HS256"] }));
  } catch {
    throw new ErrorEmpresa("Consulta sin empresa: sesión no válida");
  }
  const empresaId = empresaDelToken(payload);
  if (porToken.size > 1000) porToken.clear();
  porToken.set(token, { empresaId, hasta: Math.min(Date.now() + 60_000, (payload.exp ?? 0) * 1000) });
  return empresaId;
}

import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { dbGlobal } from "./db";
import { COOKIE_SESION, empresaDelToken, secreto } from "./empresa/contexto";
import { accesoEmpresa } from "./empresa/acceso";
import { puedeUsar } from "./empresa/suscripcion";
import type { Rol } from "@/generated/prisma/enums";

const DURACION_HORAS = 12;
/** Cada cuánto se apunta la última vez que un usuario usó la app. */
const APUNTAR_ACCESO_MS = 15 * 60_000;

export type Sesion = { id: string; nombre: string; rol: Rol; tecnicoId: string | null; empresaId: number };

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

/** Un acceso temporal caduca en la fecha indicada (vacío: nunca). */
export function accesoCaducado(caducaEn: Date | null | undefined, ahora = new Date()) {
  return Boolean(caducaEn && caducaEn.getTime() <= ahora.getTime());
}

/** Comprueba email y contraseña y guarda la cookie de sesión. Devuelve la sesión creada, o null si no puede entrar. */
export async function iniciarSesion(email: string, password: string): Promise<Sesion | null> {
  // el email es único en toda la app: identifica al usuario y, con él, su empresa
  const u = await dbGlobal.usuario.findUnique({ where: { email: email.toLowerCase().trim() } });
  // compara siempre para no revelar si el usuario existe por el tiempo de respuesta
  const ok = await bcrypt.compare(password, u?.passwordHash ?? "$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva");
  if (!u || !u.activo || !ok || accesoCaducado(u.caducaEn)) return null;
  return abrirSesion(u);
}

/** Guarda la cookie de sesión de un usuario ya comprobado. */
export async function abrirSesion(u: { id: string; nombre: string; rol: Rol; tecnicoId: string | null; empresaId: number; caducaEn?: Date | null }): Promise<Sesion> {
  await dbGlobal.usuario.update({ where: { id: u.id }, data: { ultimoAcceso: new Date() } }).catch(() => {});
  const caduca = Math.min(Date.now() + DURACION_HORAS * 3600_000, u.caducaEn?.getTime() ?? Infinity);
  const token = await new SignJWT({ nombre: u.nombre, rol: u.rol, emp: u.empresaId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(u.id)
    .setIssuedAt()
    .setExpirationTime(Math.floor(caduca / 1000))
    .sign(secreto());
  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.max(1, Math.floor((caduca - Date.now()) / 1000)),
  });
  return { id: u.id, nombre: u.nombre, rol: u.rol, tecnicoId: u.tecnicoId, empresaId: u.empresaId };
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE_SESION);
}

/**
 * Sesión del usuario. Además de la firma del token, comprueba en la base de datos que el usuario sigue activo,
 * que su acceso no ha caducado y cuál es su rol ahora: un cambio de rol o una baja tiene efecto al momento.
 */
export const sesionActual = cache(async (): Promise<Sesion | null> => {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  if (!token) return null;
  let id: string;
  let empresaId: number;
  try {
    const { payload } = await jwtVerify(token, secreto(), { algorithms: ["HS256"] });
    id = payload.sub as string;
    empresaId = empresaDelToken(payload);
  } catch {
    return null;
  }
  const u = await dbGlobal.usuario.findUnique({
    where: { id },
    select: { id: true, nombre: true, rol: true, tecnicoId: true, activo: true, caducaEn: true, empresaId: true, ultimoAcceso: true },
  });
  // la empresa de la sesión debe ser la del usuario (las consultas se limitan a la empresa del token)
  if (!u || !u.activo || accesoCaducado(u.caducaEn) || u.empresaId !== empresaId) return null;
  if (!u.ultimoAcceso || Date.now() - u.ultimoAcceso.getTime() > APUNTAR_ACCESO_MS) {
    await dbGlobal.usuario.update({ where: { id: u.id }, data: { ultimoAcceso: new Date() } }).catch(() => {});
  }
  return { id: u.id, nombre: u.nombre, rol: u.rol, tecnicoId: u.tecnicoId, empresaId: u.empresaId };
});

/** Exige sesión y, opcionalmente, uno de los roles indicados, aunque la empresa tenga el acceso cortado (página de suscripción). */
export async function requerirSesion(...roles: Rol[]): Promise<Sesion> {
  const s = await sesionActual();
  if (!s) redirect("/login");
  if (roles.length && !roles.includes(s.rol)) redirect(inicioDe(s));
  return s;
}

/** Exige sesión, el rol y que la empresa pueda usar la app (en prueba o pagando). Si no, lleva a /suscripcion. */
export async function requerir(...roles: Rol[]): Promise<Sesion> {
  const s = await requerirSesion(...roles);
  if (!puedeUsar(await accesoEmpresa(s.empresaId))) redirect("/suscripcion");
  return s;
}

/** A dónde va cada uno al entrar: el técnico, a su ruta de hoy; la oficina, al panel. */
export function inicioDe(s: Pick<Sesion, "rol">) {
  return s.rol === "TECNICO" ? "/tecnico" : "/panel";
}

export const OFICINA: Rol[] = ["ADMIN", "OFICINA"];

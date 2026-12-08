import "server-only";
import { db, dbGlobal } from "@/lib/db";

/** Visita completa para verla (oficina, técnico o propietario). */
export function visitaCompleta(id: string) {
  return db.visita.findUnique({
    where: { id },
    include: {
      piscina: { include: { cliente: true } },
      tecnico: { select: { nombre: true } },
      creadoPor: { select: { nombre: true } },
      fotos: { orderBy: [{ momento: "asc" }, { createdAt: "asc" }] },
      productos: { include: { producto: { select: { nombre: true, unidad: true } } } },
    },
  });
}

export type VisitaCompleta = NonNullable<Awaited<ReturnType<typeof visitaCompleta>>>;

/** Parte para el propietario, por su enlace público (sin sesión: no pasa por el filtro de empresa). */
export function visitaPorToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return Promise.resolve(null);
  return dbGlobal.visita.findUnique({
    where: { token },
    include: {
      empresa: { select: { razonSocial: true, telefono: true, email: true } },
      piscina: { include: { cliente: true } },
      tecnico: { select: { nombre: true } },
      creadoPor: { select: { nombre: true } },
      fotos: { orderBy: [{ momento: "asc" }, { createdAt: "asc" }] },
      productos: { include: { producto: { select: { nombre: true, unidad: true } } } },
    },
  });
}

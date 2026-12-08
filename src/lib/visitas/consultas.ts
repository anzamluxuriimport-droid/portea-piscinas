import "server-only";
import { db } from "@/lib/db";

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

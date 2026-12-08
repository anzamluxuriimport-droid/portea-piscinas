import "server-only";
import { cache } from "react";
import { dbGlobal } from "@/lib/db";
import { acceso, type Acceso } from "./suscripcion";

/** Acceso de la empresa a la app ahora (prueba, pagando, caducada…). Una consulta por petición. */
export const accesoEmpresa = cache(async (empresaId: number): Promise<Acceso> => {
  const e = await dbGlobal.empresa.findUnique({ where: { id: empresaId }, select: { pruebaHasta: true, suscripcion: true, pagadoHasta: true } });
  if (!e) return { tipo: "bloqueada" };
  return acceso(e);
});

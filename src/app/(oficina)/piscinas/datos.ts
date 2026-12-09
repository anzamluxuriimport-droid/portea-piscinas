import "server-only";
import { db } from "@/lib/db";

/** Clientes activos y técnicos para el formulario de la piscina (más los técnicos ya asignados, aunque estén de baja). */
export async function listasFormulario(tecnicosAsignados: string[] = []) {
  const [clientes, tecnicos] = await Promise.all([
    db.cliente.findMany({
      where: { activo: true },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, tipo: true, direccion: true, codigoPostal: true, municipio: true, provincia: true },
    }),
    db.tecnico.findMany({
      where: { OR: [{ activo: true }, { id: { in: tecnicosAsignados } }] },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true },
    }),
  ]);
  return { clientes, tecnicos };
}

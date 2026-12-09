import { db } from "@/lib/db";
import { sesionActual } from "@/lib/auth";
import { leer } from "@/lib/storage";

/** Foto de una visita, solo para usuarios de la misma empresa (la consulta ya queda limitada a su empresa). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await sesionActual();
  if (!s) return new Response("No autorizado", { status: 401 });
  const { id } = await params;
  const f = await db.fotoVisita.findUnique({ where: { id }, select: { ruta: true, tipo: true } });
  if (!f) return new Response("No encontrada", { status: 404 });
  const datos = await leer(f.ruta);
  return new Response(Buffer.from(datos), { headers: { "Content-Type": f.tipo, "Cache-Control": "private, max-age=86400, immutable" } });
}

import { db } from "@/lib/db";
import { sesionActual } from "@/lib/auth";
import { leer } from "@/lib/storage";

/** Firma del cliente de una visita, solo para usuarios de la misma empresa. */
export async function GET(_: Request, { params }: { params: Promise<{ visitaId: string }> }) {
  const s = await sesionActual();
  if (!s) return new Response("No autorizado", { status: 401 });
  const { visitaId } = await params;
  const v = await db.visita.findUnique({ where: { id: visitaId }, select: { firmaRuta: true } });
  if (!v?.firmaRuta) return new Response("No encontrada", { status: 404 });
  const datos = await leer(v.firmaRuta);
  return new Response(Buffer.from(datos), { headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=86400, immutable" } });
}

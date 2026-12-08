import { dbGlobal } from "@/lib/db";
import { leer } from "@/lib/storage";

/** Foto de un parte para el propietario: solo si pertenece a la visita de ese enlace y no está anulada. */
export async function GET(_: Request, { params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return new Response("No encontrada", { status: 404 });
  const f = await dbGlobal.fotoVisita.findFirst({ where: { id, visita: { token, anuladaEn: null } }, select: { ruta: true, tipo: true } });
  if (!f) return new Response("No encontrada", { status: 404 });
  return new Response(Buffer.from(await leer(f.ruta)), {
    headers: { "Content-Type": f.tipo, "Cache-Control": "private, max-age=86400", "X-Robots-Tag": "noindex" },
  });
}

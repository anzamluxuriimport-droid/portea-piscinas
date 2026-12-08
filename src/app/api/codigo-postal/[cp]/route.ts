import { buscarCodigoPostal } from "@/lib/geo/codigos-postales";

/** Poblaciones de un código postal español (datos públicos del INE, sin coste ni servicios externos). */
export async function GET(_req: Request, { params }: { params: Promise<{ cp: string }> }) {
  const { cp } = await params;
  return Response.json(buscarCodigoPostal(cp), { headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } });
}

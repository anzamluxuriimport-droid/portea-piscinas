import { db } from "@/lib/db";
import { sesionActual } from "@/lib/auth";
import { fechaMadrid } from "@/lib/formularios";
import { TIPOS_PISCINA } from "@/lib/piscinas";
import { libroRegistroPdf } from "@/lib/visitas/libro-pdf";

/** PDF del libro de registro de una piscina entre dos fechas (?desde=AAAA-MM-DD&hasta=AAAA-MM-DD). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await sesionActual();
  if (!s || s.rol === "TECNICO") return new Response("No autorizado", { status: 401 });
  const { id } = await params;
  const u = new URL(req.url);
  const hoy = new Date();
  const desde = fechaMadrid(u.searchParams.get("desde")) ?? new Date(hoy.getFullYear(), 0, 1);
  const hastaDia = fechaMadrid(u.searchParams.get("hasta")) ?? hoy;
  const hasta = new Date(hastaDia.getTime() + 86400000);
  if (hasta <= desde || hasta.getTime() - desde.getTime() > 3 * 366 * 86400000) return new Response("Fechas no válidas", { status: 400 });

  const [p, empresa] = await Promise.all([
    db.piscina.findUnique({
      where: { id },
      include: {
        cliente: true,
        visitas: {
          where: { fecha: { gte: desde, lt: hasta } },
          orderBy: { fecha: "asc" },
          include: { tecnico: { select: { nombre: true } }, creadoPor: { select: { nombre: true } } },
        },
      },
    }),
    db.empresa.findFirst(),
  ]);
  if (!p || !empresa) return new Response("No encontrada", { status: 404 });
  const dir = (a: { direccion?: string | null; codigoPostal?: string | null; municipio?: string | null }) =>
    [a.direccion, [a.codigoPostal, a.municipio].filter(Boolean).join(" ")].filter(Boolean).join(", ");

  const pdf = await libroRegistroPdf({
    empresa: { razonSocial: empresa.razonSocial, nif: empresa.nif, direccion: dir(empresa) },
    titular: { nombre: p.cliente.nombre, nif: p.cliente.nif, direccion: dir(p.cliente) || null },
    piscina: {
      nombre: p.nombre,
      direccion: dir(p),
      tipo: TIPOS_PISCINA[p.tipo],
      ubicacion: p.ubicacion,
      climatizada: p.climatizada,
      volumenM3: p.volumenM3 != null ? Number(p.volumenM3) : null,
      tratamiento: p.tratamiento,
    },
    desde,
    hasta: hastaDia,
    generado: new Date(),
    visitas: p.visitas.map((v) => ({
      fecha: v.fecha,
      tecnico: v.tecnico?.nombre ?? v.creadoPor.nombre,
      valores: v,
      transparente: v.transparente,
      medidasCorrectoras: v.medidasCorrectoras,
      observaciones: v.observaciones,
      cierre: v.cierre,
      anulada: v.anuladaEn ? { en: v.anuladaEn, motivo: v.anuladaMotivo } : null,
    })),
  });
  const nombre = `libro-registro-${p.nombre.normalize("NFD").replace(/[^\w]+/g, "-").toLowerCase()}.pdf`;
  return new Response(Buffer.from(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nombre}"`, "Cache-Control": "private, no-store" },
  });
}

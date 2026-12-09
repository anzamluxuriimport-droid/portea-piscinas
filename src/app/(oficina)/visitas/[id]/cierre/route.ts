import { db } from "@/lib/db";
import { sesionActual } from "@/lib/auth";
import { datosComunes, nombreArchivo, respuestaPdf } from "@/lib/sanidad/datos";
import { comunicadoCierrePdf } from "@/lib/sanidad/pdf";

/** PDF del comunicado de cierre del vaso (RD 742/2013, art. 12) de un parte con situación de cierre. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await sesionActual();
  if (!s || s.rol === "TECNICO") return new Response("No autorizado", { status: 401 });
  const { id } = await params;
  const v = await db.visita.findUnique({
    where: { id },
    include: { piscina: { include: { cliente: true } }, tecnico: { select: { nombre: true } }, creadoPor: { select: { nombre: true } } },
  });
  if (!v) return new Response("No encontrado", { status: 404 });
  if (!v.cierre || v.anuladaEn) return new Response("Este parte no tiene situación de cierre del vaso", { status: 400 });
  const comunes = await datosComunes(v.piscina);
  if (!comunes) return new Response("Faltan los datos de la empresa", { status: 400 });
  const pdf = await comunicadoCierrePdf({
    ...comunes,
    control: {
      fecha: v.fecha,
      tecnico: v.tecnico?.nombre ?? v.creadoPor.nombre,
      tratamiento: v.piscina.tratamiento,
      valores: v,
      transparente: v.transparente,
      medidasCorrectoras: v.medidasCorrectoras,
      observaciones: v.observaciones,
    },
  });
  return respuestaPdf(pdf, nombreArchivo("cierre-vaso", v.piscina.nombre));
}

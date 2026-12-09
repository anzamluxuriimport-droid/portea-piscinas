import { db } from "@/lib/db";
import { sesionActual } from "@/lib/auth";
import { datosComunes, nombreArchivo, respuestaPdf } from "@/lib/sanidad/datos";
import { notificacionIncidenciaPdf } from "@/lib/sanidad/pdf";

/** PDF de la notificación de una situación de incidencia (RD 742/2013, art. 13 y anexo V). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await sesionActual();
  if (!s || s.rol === "TECNICO") return new Response("No autorizado", { status: 401 });
  const { id } = await params;
  const i = await db.incidencia.findUnique({ where: { id }, include: { piscina: { include: { cliente: true } } } });
  if (!i) return new Response("No encontrada", { status: 404 });
  const comunes = await datosComunes(i.piscina);
  if (!comunes) return new Response("Faltan los datos de la empresa", { status: 400 });
  const pdf = await notificacionIncidenciaPdf({
    ...comunes,
    incidencia: {
      fecha: i.fecha,
      tipo: i.tipo,
      otraDescripcion: i.otraDescripcion,
      afectados: i.afectados,
      sexo: i.sexo,
      edad: i.edad,
      accion: i.accion,
      descripcion: i.descripcion,
      medidas: i.medidas,
      notificadaEn: i.notificadaEn,
    },
  });
  return respuestaPdf(pdf, nombreArchivo("incidencia", i.piscina.nombre));
}

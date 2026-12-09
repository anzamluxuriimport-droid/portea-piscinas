"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { fechaMadrid, num, opc, txt } from "@/lib/formularios";
import { conMensaje } from "@/components/Mensaje";
import { esAccionIncidencia, esSexo, esTipoIncidencia, problemaIncidencia, type DatosIncidencia } from "@/lib/sanidad/normativa";

const ficha = (piscinaId: string) => `/piscinas/${piscinaId}`;
const volver = (piscinaId: string, tipo: "ok" | "error", texto: string) => redirect(`${conMensaje(ficha(piscinaId), tipo, texto)}#incidencias`);
const corto = (s: string | null, max: number) => (s ? s.slice(0, max) : null);

/** Registra una situación de incidencia (art. 13) de una piscina. */
export async function crearIncidencia(fd: FormData) {
  const s = await requerir(...OFICINA);
  const piscinaId = txt(fd, "piscinaId");
  const piscina = await db.piscina.findUnique({ where: { id: piscinaId }, select: { id: true } });
  if (!piscina) redirect("/piscinas");
  const tipo = txt(fd, "tipo");
  const accion = txt(fd, "accion");
  const sexo = txt(fd, "sexo");
  const d: DatosIncidencia = {
    tipo: esTipoIncidencia(tipo) ? tipo : "OTRA",
    otraDescripcion: corto(opc(fd, "otraDescripcion"), 200),
    fecha: fechaMadrid(txt(fd, "fecha")),
    afectados: num(fd, "afectados"),
    sexo: esSexo(sexo) ? sexo : null,
    edad: corto(opc(fd, "edad"), 40),
    accion: esAccionIncidencia(accion) ? accion : "SIN_CIERRE",
  };
  const problema = problemaIncidencia(d);
  if (problema) volver(piscinaId, "error", problema);
  await db.incidencia.create({
    data: {
      piscinaId,
      creadoPorId: s.id,
      tipo: d.tipo,
      otraDescripcion: d.tipo === "OTRA" ? d.otraDescripcion : null,
      fecha: d.fecha!,
      afectados: d.afectados!,
      sexo: d.sexo,
      edad: d.edad,
      accion: d.accion,
      descripcion: corto(opc(fd, "descripcion"), 2000),
      medidas: corto(opc(fd, "medidas"), 2000),
    },
  });
  revalidatePath(ficha(piscinaId));
  volver(piscinaId, "ok", "Incidencia registrada. Descarga la notificación y envíala a Sanidad.");
}

/** Apunta cuándo y a quién se ha notificado la incidencia. */
export async function marcarNotificada(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const i = await db.incidencia.findUnique({ where: { id }, select: { piscinaId: true, fecha: true } });
  if (!i) redirect("/piscinas");
  const en = fechaMadrid(txt(fd, "notificadaEn")) ?? new Date();
  if (en < new Date(i.fecha.getTime() - 86400000) || en.getTime() > Date.now() + 86400000) volver(i.piscinaId, "error", "Revisa la fecha de la notificación");
  await db.incidencia.update({ where: { id }, data: { notificadaEn: en, notificadaA: corto(opc(fd, "notificadaA"), 200) } });
  revalidatePath(ficha(i.piscinaId));
  volver(i.piscinaId, "ok", "Incidencia marcada como notificada");
}

/** Borra una incidencia mal registrada. Solo si aún no se ha notificado. */
export async function borrarIncidencia(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const i = await db.incidencia.findUnique({ where: { id }, select: { piscinaId: true } });
  if (!i) redirect("/piscinas");
  const n = await db.incidencia.deleteMany({ where: { id, notificadaEn: null } });
  revalidatePath(ficha(i.piscinaId));
  volver(i.piscinaId, n.count ? "ok" : "error", n.count ? "Incidencia borrada" : "Una incidencia ya notificada no se puede borrar");
}

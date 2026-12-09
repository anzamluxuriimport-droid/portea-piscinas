"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { txt } from "@/lib/formularios";
import { conMensaje } from "@/components/Mensaje";

/** Anula un parte (no se borra: queda en el registro con fecha y motivo). No se puede deshacer. */
export async function anularVisita(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const motivo = txt(fd, "motivo").slice(0, 500);
  if (motivo.length < 5) redirect(conMensaje(`/visitas/${id}`, "error", "Escribe el motivo de la anulación"));
  const n = await db.visita.updateMany({ where: { id, anuladaEn: null }, data: { anuladaEn: new Date(), anuladaMotivo: motivo } });
  revalidatePath("/visitas");
  redirect(conMensaje(`/visitas/${id}`, n.count ? "ok" : "error", n.count ? "Parte anulado" : "Este parte ya estaba anulado"));
}

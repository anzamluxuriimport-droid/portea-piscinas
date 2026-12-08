"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, type Tx } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { txt } from "@/lib/formularios";
import { ordenarPorCercania } from "@/lib/rutas";
import { empresaActual } from "@/lib/empresa/contexto";
import { conMensaje } from "@/components/Mensaje";

function rutaDe(fd: FormData) {
  const tecnicoId = txt(fd, "tecnicoId");
  const dia = Number(txt(fd, "dia"));
  if (!tecnicoId || !Number.isInteger(dia) || dia < 1 || dia > 7) redirect("/rutas");
  return { tecnicoId, dia, url: `/rutas?tecnico=${tecnicoId}&dia=${dia}` };
}

/** Guarda el orden 1, 2, 3… en el orden dado. */
async function numerar(tx: Tx, ids: string[]) {
  for (const [i, id] of ids.entries()) await tx.paradaRuta.update({ where: { id }, data: { orden: i + 1 } });
}

async function paradasDe(tx: Tx, tecnicoId: string, dia: number) {
  return tx.paradaRuta.findMany({ where: { tecnicoId, diaSemana: dia }, orderBy: [{ orden: "asc" }, { createdAt: "asc" }] });
}

function terminar(url: string, ok?: string): never {
  revalidatePath("/rutas");
  revalidatePath("/piscinas");
  redirect(ok ? conMensaje(url, "ok", ok) : url);
}

/** Sube o baja una parada un puesto. */
export async function moverParada(fd: FormData) {
  await requerir(...OFICINA);
  const { tecnicoId, dia, url } = rutaDe(fd);
  const id = txt(fd, "id");
  const paso = txt(fd, "direccion") === "arriba" ? -1 : 1;
  await db.$transaction(async (tx) => {
    const ids = (await paradasDe(tx, tecnicoId, dia)).map((p) => p.id);
    const i = ids.indexOf(id);
    const j = i + paso;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await numerar(tx, ids);
  });
  terminar(url);
}

/** Quita una piscina de la ruta de ese día (la piscina sigue en la cartera). */
export async function quitarParada(fd: FormData) {
  await requerir(...OFICINA);
  const { tecnicoId, dia, url } = rutaDe(fd);
  await db.$transaction(async (tx) => {
    await tx.paradaRuta.deleteMany({ where: { id: txt(fd, "id"), tecnicoId, diaSemana: dia } });
    await numerar(tx, (await paradasDe(tx, tecnicoId, dia)).map((p) => p.id));
  });
  terminar(url, "Piscina quitada de la ruta de este día");
}

/** Añade una piscina al final de la ruta. Si ese día la visitaba otro técnico, pasa a este. */
export async function anadirParada(fd: FormData) {
  await requerir(...OFICINA);
  const { tecnicoId, dia, url } = rutaDe(fd);
  const piscinaId = txt(fd, "piscinaId");
  if (!piscinaId) redirect(conMensaje(url, "error", "Elige una piscina"));
  const piscina = await db.piscina.findUnique({ where: { id: piscinaId }, select: { activa: true } });
  if (!piscina?.activa) redirect(conMensaje(url, "error", "Esa piscina está dada de baja"));
  await db.$transaction(async (tx) => {
    const ultimo = await tx.paradaRuta.aggregate({ where: { tecnicoId, diaSemana: dia }, _max: { orden: true } });
    const orden = (ultimo._max.orden ?? 0) + 1;
    const antes = await tx.paradaRuta.findFirst({ where: { piscinaId, diaSemana: dia } });
    if (antes) {
      if (antes.tecnicoId === tecnicoId) return;
      await tx.paradaRuta.update({ where: { id: antes.id }, data: { tecnicoId, orden } });
      await numerar(tx, (await paradasDe(tx, antes.tecnicoId, dia)).map((p) => p.id));
    } else {
      await tx.paradaRuta.create({ data: { piscinaId, tecnicoId, diaSemana: dia, orden } });
    }
  });
  terminar(url, "Piscina añadida al final de la ruta");
}

/** Ordena la ruta para hacer menos km, saliendo de la base de la empresa si está en el mapa. */
export async function ordenarRuta(fd: FormData) {
  await requerir(...OFICINA);
  const { tecnicoId, dia, url } = rutaDe(fd);
  const empresa = await db.empresa.findUnique({ where: { id: await empresaActual() }, select: { latitud: true, longitud: true } });
  const base = empresa?.latitud != null && empresa.longitud != null ? { lat: empresa.latitud, lng: empresa.longitud } : null;
  await db.$transaction(async (tx) => {
    const paradas = await tx.paradaRuta.findMany({
      where: { tecnicoId, diaSemana: dia },
      orderBy: [{ orden: "asc" }, { createdAt: "asc" }],
      include: { piscina: { select: { latitud: true, longitud: true } } },
    });
    const orden = ordenarPorCercania(paradas.map((p) => ({ id: p.id, lat: p.piscina.latitud, lng: p.piscina.longitud })), base);
    await numerar(tx, orden.map((p) => p.id));
  });
  terminar(url, base ? "Ruta ordenada por cercanía desde la base" : "Ruta ordenada por cercanía (pon la base de la empresa en el mapa para salir desde allí)");
}

/** Copia la ruta de este día a otro día del mismo técnico (añade al final las piscinas que aún no visita ese día). */
export async function copiarRuta(fd: FormData) {
  await requerir(...OFICINA);
  const { tecnicoId, dia, url } = rutaDe(fd);
  const destino = Number(txt(fd, "destino"));
  if (!Number.isInteger(destino) || destino < 1 || destino > 7 || destino === dia) redirect(conMensaje(url, "error", "Elige otro día"));
  let copiadas = 0;
  let ocupadas = 0;
  await db.$transaction(async (tx) => {
    const origen = await paradasDe(tx, tecnicoId, dia);
    const yaEseDia = new Set((await tx.paradaRuta.findMany({ where: { diaSemana: destino, piscinaId: { in: origen.map((p) => p.piscinaId) } }, select: { piscinaId: true } })).map((p) => p.piscinaId));
    const ultimo = await tx.paradaRuta.aggregate({ where: { tecnicoId, diaSemana: destino }, _max: { orden: true } });
    let orden = ultimo._max.orden ?? 0;
    for (const p of origen) {
      if (yaEseDia.has(p.piscinaId)) { ocupadas++; continue; }
      await tx.paradaRuta.create({ data: { piscinaId: p.piscinaId, tecnicoId, diaSemana: destino, orden: ++orden } });
      copiadas++;
    }
  });
  terminar(`/rutas?tecnico=${tecnicoId}&dia=${destino}`, `${copiadas} piscinas copiadas${ocupadas ? ` (${ocupadas} ya tenían visita ese día)` : ""}`);
}

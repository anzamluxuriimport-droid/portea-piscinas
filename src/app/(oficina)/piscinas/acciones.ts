"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, type Tx } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { bool, num, opc, txt } from "@/lib/formularios";
import { TIPOS_PISCINA, TRATAMIENTOS, UBICACIONES } from "@/lib/piscinas";
import { leerCoordenadas } from "@/lib/rutas";
import { localizarDireccion } from "@/lib/geo/localizar";
import { conMensaje } from "@/components/Mensaje";
import { archivos, ErrorFoto, guardarFotoEquipo, MAX_FOTOS_EQUIPO } from "@/lib/visitas/fotos";
import { borrar as borrarArchivo } from "@/lib/storage";
import type { TipoPiscina, Tratamiento, Ubicacion } from "@/generated/prisma/enums";

function datosPiscina(fd: FormData) {
  const tipo = txt(fd, "tipo") as TipoPiscina;
  const tratamiento = txt(fd, "tratamiento") as Tratamiento;
  const ubicacion = txt(fd, "ubicacion") as Ubicacion;
  const volumen = num(fd, "volumenM3");
  const precio = num(fd, "precioMensual");
  return {
    clienteId: txt(fd, "clienteId"),
    nombre: txt(fd, "nombre"),
    tipo: tipo in TIPOS_PISCINA ? tipo : "PRIVADA",
    ubicacion: ubicacion in UBICACIONES ? ubicacion : "EXTERIOR",
    climatizada: bool(fd, "climatizada"),
    direccion: txt(fd, "direccion"),
    codigoPostal: txt(fd, "codigoPostal"),
    municipio: txt(fd, "municipio"),
    provincia: txt(fd, "provincia"),
    volumenM3: volumen != null && volumen > 0 ? volumen : null,
    tratamiento: tratamiento in TRATAMIENTOS ? tratamiento : "CLORO",
    equipo: opc(fd, "equipo"),
    acceso: opc(fd, "acceso"),
    precioMensual: precio != null && precio >= 0 ? precio : null,
    notas: opc(fd, "notas"),
  };
}

function problema(d: ReturnType<typeof datosPiscina>) {
  if (!d.clienteId) return "Elige el cliente";
  if (!d.nombre) return "Ponle un nombre a la piscina (p. ej. «Casa Puig»)";
  if (!d.direccion || !d.codigoPostal || !d.municipio) return "Falta la dirección de la piscina";
  if (d.volumenM3 != null && d.volumenM3 > 100000) return "Revisa el volumen (en m³)";
  return null;
}

/** Coordenadas: las pegadas a mano mandan; si no, las de antes si no ha cambiado la dirección; si no, se busca la dirección. */
async function coordenadas(fd: FormData, d: ReturnType<typeof datosPiscina>, antes?: { direccion: string; codigoPostal: string; municipio: string; latitud: number | null; longitud: number | null } | null) {
  const pegadas = txt(fd, "coordenadas");
  if (pegadas) {
    const c = leerCoordenadas(pegadas);
    return c ? { latitud: c.lat, longitud: c.lng, aviso: null } : { latitud: antes?.latitud ?? null, longitud: antes?.longitud ?? null, aviso: "No entiendo las coordenadas pegadas: se han dejado como estaban." };
  }
  const misma = antes && antes.direccion === d.direccion && antes.codigoPostal === d.codigoPostal && antes.municipio === d.municipio;
  if (misma && antes.latitud != null) return { latitud: antes.latitud, longitud: antes.longitud, aviso: null };
  const p = await localizarDireccion(d);
  return p
    ? { latitud: p.lat, longitud: p.lng, aviso: null }
    : { latitud: null, longitud: null, aviso: "No he encontrado la dirección en el mapa. Puedes pegar las coordenadas de Google Maps." };
}

/** Técnico de cada día de la semana (campos dia1 … dia7; vacío = ese día no se visita). */
function rutaDelFormulario(fd: FormData): Map<number, string> {
  const ruta = new Map<number, string>();
  for (let dia = 1; dia <= 7; dia++) {
    const t = opc(fd, `dia${dia}`);
    if (t) ruta.set(dia, t);
  }
  return ruta;
}

/**
 * Pone la piscina en la ruta del técnico de cada día (al final de su orden) y la quita de los días sin técnico.
 * Si un día ya estaba con el mismo técnico, conserva su sitio en la ruta.
 */
async function aplicarRuta(tx: Tx, piscinaId: string, ruta: Map<number, string>) {
  const actuales = await tx.paradaRuta.findMany({ where: { piscinaId } });
  for (const a of actuales) {
    if (!ruta.has(a.diaSemana)) await tx.paradaRuta.delete({ where: { id: a.id } });
  }
  for (const [dia, tecnicoId] of ruta) {
    const a = actuales.find((x) => x.diaSemana === dia);
    if (a && a.tecnicoId === tecnicoId) continue;
    const ultimo = await tx.paradaRuta.aggregate({ where: { tecnicoId, diaSemana: dia }, _max: { orden: true } });
    const orden = (ultimo._max.orden ?? 0) + 1;
    if (a) await tx.paradaRuta.update({ where: { id: a.id }, data: { tecnicoId, orden } });
    else await tx.paradaRuta.create({ data: { piscinaId, tecnicoId, diaSemana: dia, orden } });
  }
}

export async function crearPiscina(fd: FormData) {
  await requerir(...OFICINA);
  const d = datosPiscina(fd);
  const p = problema(d);
  const volver = `/piscinas/nueva${d.clienteId ? `?cliente=${d.clienteId}` : ""}`;
  if (p) redirect(conMensaje(volver, "error", p));
  const { aviso, ...coords } = await coordenadas(fd, d);
  const ruta = rutaDelFormulario(fd);
  // primero la piscina (fuera de la transacción: la comprobación de enlaces por empresa la tiene que ver ya guardada)
  const piscina = await db.piscina.create({ data: { ...d, ...coords } });
  await db.$transaction((tx) => aplicarRuta(tx, piscina.id, ruta));
  revalidatePath("/piscinas");
  revalidatePath("/rutas");
  redirect(conMensaje(`/piscinas/${piscina.id}`, aviso ? "error" : "ok", aviso ? `Piscina guardada. ${aviso}` : "Piscina guardada"));
}

export async function guardarPiscina(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const d = datosPiscina(fd);
  const p = problema(d);
  if (p) redirect(conMensaje(`/piscinas/${id}?editar=1`, "error", p));
  const antes = await db.piscina.findUnique({ where: { id }, select: { direccion: true, codigoPostal: true, municipio: true, latitud: true, longitud: true } });
  if (!antes) redirect("/piscinas");
  const { aviso, ...coords } = await coordenadas(fd, d, antes);
  const ruta = rutaDelFormulario(fd);
  await db.$transaction(async (tx) => {
    await tx.piscina.update({ where: { id }, data: { ...d, ...coords } });
    await aplicarRuta(tx, id, ruta);
  });
  revalidatePath("/piscinas");
  revalidatePath("/rutas");
  redirect(conMensaje(`/piscinas/${id}`, aviso ? "error" : "ok", aviso ? `Piscina guardada. ${aviso}` : "Piscina guardada"));
}

/** Dar de baja una piscina (se conserva su historial) y sacarla de las rutas. */
export async function bajaPiscina(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const activa = fd.get("activa") === "1";
  await db.$transaction(async (tx) => {
    await tx.piscina.update({ where: { id }, data: { activa } });
    if (!activa) await tx.paradaRuta.deleteMany({ where: { piscinaId: id } });
  });
  revalidatePath("/piscinas");
  revalidatePath("/rutas");
  redirect(conMensaje(`/piscinas/${id}`, "ok", activa ? "Piscina reactivada. Vuelve a ponerla en una ruta." : "Piscina dada de baja y quitada de las rutas"));
}

/** Sube fotos del equipo de la piscina (ya reducidas en el navegador). */
export async function subirFotosEquipo(fd: FormData): Promise<{ error?: string }> {
  const s = await requerir(...OFICINA);
  const piscinaId = txt(fd, "piscinaId");
  const descripcion = txt(fd, "descripcion").slice(0, 120) || null;
  const piscina = await db.piscina.findUnique({ where: { id: piscinaId }, select: { id: true, _count: { select: { fotos: true } } } });
  if (!piscina) return { error: "Piscina no encontrada" };
  const lista = archivos(fd, "fotos");
  if (!lista.length) return { error: "Elige al menos una foto" };
  if (piscina._count.fotos + lista.length > MAX_FOTOS_EQUIPO) return { error: `Como máximo ${MAX_FOTOS_EQUIPO} fotos por piscina` };
  try {
    const fotos = await Promise.all(lista.map((f) => guardarFotoEquipo(s.empresaId, f)));
    await db.fotoPiscina.createMany({ data: fotos.map((f) => ({ ...f, piscinaId: piscina.id, descripcion })) });
  } catch (e) {
    return { error: e instanceof ErrorFoto ? e.message : "No se han podido guardar las fotos. Prueba otra vez." };
  }
  revalidatePath(`/piscinas/${piscina.id}`);
  return {};
}

export async function borrarFotoEquipo(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const f = await db.fotoPiscina.findUnique({ where: { id }, select: { id: true, ruta: true, piscinaId: true } });
  if (!f) redirect("/piscinas");
  await db.fotoPiscina.delete({ where: { id: f.id } });
  await borrarArchivo(f.ruta).catch(() => undefined);
  revalidatePath(`/piscinas/${f.piscinaId}`);
  redirect(conMensaje(`/piscinas/${f.piscinaId}`, "ok", "Foto borrada"));
}

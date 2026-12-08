"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { fechaMadrid, num, opc, txt } from "@/lib/formularios";
import { conMensaje } from "@/components/Mensaje";
import { aCentimos, periodoValido, TIPOS_IVA } from "@/lib/facturacion/importes";
import {
  anadirLinea,
  anularFactura,
  borrarBorrador,
  crearBorrador,
  crearRectificativa,
  emitirFactura,
  ErrorFactura,
  generarFacturasMes,
  quitarLinea,
} from "@/lib/facturacion/facturas";

const ruta = (id: string) => `/facturas/${id}`;

async function intentar<T>(destinoError: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ErrorFactura) redirect(conMensaje(destinoError, "error", e.message));
    throw e;
  }
}

export async function generarMes(fd: FormData) {
  const s = await requerir(...OFICINA);
  const periodo = txt(fd, "periodo");
  if (!periodoValido(periodo)) redirect(conMensaje("/facturas", "error", "Elige el mes"));
  const r = await generarFacturasMes(periodo, s.id);
  revalidatePath("/facturas");
  const aviso = r.sinPrecio ? ` ${r.sinPrecio} productos usados no tienen precio y no se han incluido: ponles precio en Productos.` : "";
  redirect(
    conMensaje(`/facturas?estado=BORRADOR`, r.creadas ? "ok" : "error",
      r.creadas ? `${r.creadas} borradores creados. Revísalos y emítelos.${aviso}` : `No hay nada nuevo que facturar en ese mes.${aviso}`),
  );
}

export async function nuevaFactura(fd: FormData) {
  const s = await requerir(...OFICINA);
  const f = await crearBorrador(txt(fd, "clienteId"), s.id);
  redirect(ruta(f.id));
}

export async function guardarDatos(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const venc = fechaMadrid(opc(fd, "vencimiento"));
  await db.factura.updateMany({
    where: { id, estado: "BORRADOR" },
    data: { descripcion: txt(fd, "descripcion").slice(0, 500) || "Mantenimiento de piscina", observaciones: opc(fd, "observaciones"), formaPago: opc(fd, "formaPago"), vencimiento: venc },
  });
  redirect(conMensaje(ruta(id), "ok", "Guardado"));
}

export async function nuevaLinea(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const cantidad = num(fd, "cantidad") ?? 1;
  const precio = num(fd, "precio");
  const iva = Number(txt(fd, "ivaPct") || 21);
  if (precio == null) redirect(conMensaje(ruta(id), "error", "Escribe el precio"));
  if (!(TIPOS_IVA as readonly number[]).includes(iva)) redirect(conMensaje(ruta(id), "error", "IVA no válido"));
  await intentar(ruta(id), () => anadirLinea(id, txt(fd, "concepto"), cantidad, aCentimos(precio), iva));
  redirect(ruta(id));
}

export async function borrarLinea(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  await quitarLinea(id, txt(fd, "lineaId"));
  redirect(ruta(id));
}

export async function borrar(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  await intentar(ruta(id), () => borrarBorrador(id));
  redirect(conMensaje("/facturas", "ok", "Borrador eliminado"));
}

export async function emitir(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const f = await intentar(ruta(id), () => emitirFactura(id));
  revalidatePath("/facturas");
  redirect(conMensaje(ruta(id), "ok", `Factura ${f.numSerie} emitida`));
}

export async function anular(fd: FormData) {
  await requerir("ADMIN");
  const id = txt(fd, "id");
  await intentar(ruta(id), () => anularFactura(id, txt(fd, "motivo")));
  revalidatePath("/facturas");
  redirect(conMensaje(ruta(id), "ok", "Factura anulada"));
}

export async function rectificar(fd: FormData) {
  const s = await requerir("ADMIN");
  const id = txt(fd, "id");
  const r = await intentar(ruta(id), () => crearRectificativa(id, txt(fd, "motivo"), s.id));
  redirect(conMensaje(ruta(r.id), "ok", "Borrador de rectificativa creado: ajusta las líneas y emítela"));
}

export async function marcarCobro(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const cobrada = txt(fd, "cobrada") === "1";
  await db.factura.updateMany({ where: { id, estado: "EMITIDA" }, data: { cobradaEn: cobrada ? new Date() : null } });
  revalidatePath("/facturas");
  redirect(ruta(id));
}

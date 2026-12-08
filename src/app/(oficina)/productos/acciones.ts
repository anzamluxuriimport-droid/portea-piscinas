"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { bool, num, opc, txt } from "@/lib/formularios";
import { conMensaje } from "@/components/Mensaje";
import { PRODUCTOS_HABITUALES } from "@/lib/visitas/productos-habituales";
import { existencias } from "@/lib/stock/existencias";

const IVAS = [0, 4, 10, 21];

export async function guardarProducto(fd: FormData) {
  await requerir(...OFICINA);
  const id = opc(fd, "id");
  const nombre = txt(fd, "nombre").slice(0, 120);
  const unidad = txt(fd, "unidad").slice(0, 20) || "ud";
  const precio = num(fd, "precio");
  const iva = num(fd, "ivaPct") ?? 21;
  if (!nombre) redirect(conMensaje("/productos", "error", "Escribe el nombre del producto"));
  if (precio != null && (precio < 0 || precio > 100000)) redirect(conMensaje("/productos", "error", "Revisa el precio"));
  if (!IVAS.includes(iva)) redirect(conMensaje("/productos", "error", "IVA no válido"));
  const minimo = num(fd, "stockMinimo");
  if (minimo != null && (minimo < 0 || minimo > 1_000_000)) redirect(conMensaje("/productos", "error", "Revisa el stock mínimo"));
  const data = { nombre, unidad, precio, ivaPct: iva, facturable: bool(fd, "facturable"), stockMinimo: minimo };
  if (id) await db.producto.update({ where: { id }, data });
  else await db.producto.create({ data });
  revalidatePath("/productos");
  redirect(conMensaje("/productos", "ok", id ? "Producto guardado" : "Producto añadido"));
}

/** Los productos no se borran (salen en partes antiguos): se dan de baja o de alta. */
export async function cambiarActivo(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const activo = txt(fd, "activo") === "1";
  await db.producto.update({ where: { id }, data: { activo } });
  revalidatePath("/productos");
  redirect(conMensaje("/productos", "ok", activo ? "Producto reactivado" : "Producto dado de baja"));
}

/** Añade los productos habituales que la empresa aún no tenga (por nombre). */
export async function anadirHabituales() {
  await requerir(...OFICINA);
  const ya = new Set((await db.producto.findMany({ select: { nombre: true } })).map((x) => x.nombre.toLowerCase()));
  const nuevos = PRODUCTOS_HABITUALES.filter((x) => !ya.has(x.nombre.toLowerCase()));
  if (nuevos.length) await db.producto.createMany({ data: nuevos.map((x) => ({ nombre: x.nombre, unidad: x.unidad })) });
  revalidatePath("/productos");
  redirect(conMensaje("/productos", "ok", `${nuevos.length} productos añadidos. Pon tus precios de venta en los que cobres aparte.`));
}

/** Entrada de almacén (compra) o recuento (lo que hay de verdad). La primera activa el control de existencias. */
export async function apuntarStock(fd: FormData) {
  const s = await requerir(...OFICINA);
  const productoId = txt(fd, "productoId");
  const tipo = txt(fd, "tipo") === "AJUSTE" ? "AJUSTE" : "ENTRADA";
  const cantidad = num(fd, "cantidad");
  const nota = txt(fd, "nota").slice(0, 200) || null;
  const volver = "/productos?stock=1";
  if (cantidad == null || cantidad < 0 || cantidad > 1_000_000) redirect(conMensaje(volver, "error", "Escribe una cantidad válida"));
  if (tipo === "ENTRADA" && cantidad === 0) redirect(conMensaje(volver, "error", "La entrada tiene que ser mayor que cero"));
  const p = await db.producto.findUnique({ where: { id: productoId }, select: { id: true, nombre: true, controlStock: true } });
  if (!p) redirect(conMensaje(volver, "error", "Elige un producto"));
  let diferencia = cantidad;
  if (!p.controlStock) {
    // empieza a llevar el stock ahora: lo gastado antes no cuenta
    await db.producto.update({ where: { id: p.id }, data: { controlStock: true, stockDesde: new Date() } });
  } else if (tipo === "AJUSTE") {
    const actual = (await existencias([p.id])).get(p.id)?.stock ?? 0;
    diferencia = Math.round((cantidad - actual) * 1000) / 1000;
  }
  if (diferencia !== 0 || tipo === "ENTRADA") {
    await db.movimientoStock.create({ data: { productoId: p.id, tipo, cantidad: diferencia, nota, apuntadoPor: s.nombre } });
  }
  revalidatePath("/productos");
  redirect(conMensaje(volver, "ok", tipo === "ENTRADA" ? `Entrada apuntada: ${p.nombre}` : `Recuento guardado: ${p.nombre}`));
}

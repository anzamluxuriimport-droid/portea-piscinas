"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { bool, num, opc, txt } from "@/lib/formularios";
import { conMensaje } from "@/components/Mensaje";
import { PRODUCTOS_HABITUALES } from "@/lib/visitas/productos-habituales";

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
  const data = { nombre, unidad, precio, ivaPct: iva, facturable: bool(fd, "facturable") };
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

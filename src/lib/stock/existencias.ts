import "server-only";
import { db } from "@/lib/db";

export type Existencia = { stock: number; minimo: number | null; reponer: boolean };

/** Hay que reponer cuando quedan existencias por debajo (o igual) del mínimo, o ya no queda nada. */
export function hayQueReponer(stock: number, minimo: number | null) {
  return stock <= 0 || (minimo != null && stock <= minimo);
}

/**
 * Existencias de los productos con control de stock: entradas y recuentos menos lo gastado en los partes
 * de visita no anulados desde que se empezó a llevar el stock.
 */
export async function existencias(ids?: string[]): Promise<Map<string, Existencia>> {
  const productos = await db.producto.findMany({
    where: { controlStock: true, ...(ids ? { id: { in: ids } } : {}) },
    select: { id: true, stockDesde: true, stockMinimo: true },
  });
  const res = new Map<string, Existencia>();
  if (!productos.length) return res;
  const movs = await db.movimientoStock.groupBy({ by: ["productoId"], where: { productoId: { in: productos.map((p) => p.id) } }, _sum: { cantidad: true } });
  const entradas = new Map(movs.map((m) => [m.productoId, Number(m._sum.cantidad ?? 0)]));
  const gastos = await Promise.all(
    productos.map((p) =>
      db.productoVisita.aggregate({
        where: { productoId: p.id, visita: { anuladaEn: null, ...(p.stockDesde ? { fecha: { gte: p.stockDesde } } : {}) } },
        _sum: { cantidad: true },
      }),
    ),
  );
  productos.forEach((p, i) => {
    const stock = Math.round(((entradas.get(p.id) ?? 0) - Number(gastos[i]._sum.cantidad ?? 0)) * 1000) / 1000;
    const minimo = p.stockMinimo != null ? Number(p.stockMinimo) : null;
    res.set(p.id, { stock, minimo, reponer: hayQueReponer(stock, minimo) });
  });
  return res;
}

/** Productos activos que hay que reponer, para los avisos del panel. */
export async function paraReponer() {
  const ex = await existencias();
  const ids = [...ex].filter(([, e]) => e.reponer).map(([id]) => id);
  if (!ids.length) return [];
  const productos = await db.producto.findMany({ where: { id: { in: ids }, activo: true }, select: { id: true, nombre: true, unidad: true }, orderBy: { nombre: "asc" } });
  return productos.map((p) => ({ ...p, ...ex.get(p.id)! }));
}

export function verCantidad(n: number) {
  return n.toLocaleString("es-ES", { maximumFractionDigits: 3 });
}

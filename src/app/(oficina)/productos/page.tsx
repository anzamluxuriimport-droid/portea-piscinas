import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { verEuros } from "@/lib/piscinas";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { anadirHabituales, cambiarActivo, guardarProducto } from "./acciones";
import { PRODUCTOS_HABITUALES } from "@/lib/visitas/productos-habituales";
import { ElegirProducto } from "./ElegirProducto";

export const metadata: Metadata = { title: "Productos" };

type Prod = { id?: string; nombre?: string; unidad?: string; precio?: unknown; ivaPct?: unknown; facturable?: boolean };

function Campos({ p }: { p?: Prod }) {
  return (
    <div className="rejilla">
      {p?.id && <input type="hidden" name="id" value={p.id} />}
      <ElegirProducto nombre={p?.nombre ?? ""} lista={PRODUCTOS_HABITUALES} />
      <label>Unidad
        <select name="unidad" id="unidad-producto" defaultValue={p?.unidad ?? "kg"}>
          {["kg", "g", "L", "ml", "ud", "pastilla", "saco"].map((u) => <option key={u}>{u}</option>)}
        </select>
      </label>
      <label>Precio de venta por unidad (sin IVA)<input name="precio" inputMode="decimal" defaultValue={p?.precio != null ? String(p.precio).replace(".", ",") : ""} placeholder="0,00" /></label>
      <label>IVA
        <select name="ivaPct" defaultValue={String(Number(p?.ivaPct ?? 21))}>
          {[21, 10, 4, 0].map((i) => <option key={i} value={i}>{i} %</option>)}
        </select>
      </label>
      <label className="check"><input type="checkbox" name="facturable" defaultChecked={p?.facturable ?? true} /> Se cobra aparte de la cuota</label>
    </div>
  );
}

export default async function Productos({ searchParams }: { searchParams: Promise<ParamsMensaje & { editar?: string; bajas?: string }> }) {
  await requerir(...OFICINA);
  const p = await searchParams;
  const productos = await db.producto.findMany({ where: { activo: !p.bajas }, orderBy: { nombre: "asc" } });
  const editando = p.editar ? productos.find((x) => x.id === p.editar) : undefined;
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Productos</h1>
          <p className="suave">Lo que el técnico anota en el parte. Los que se cobran aparte saldrán en la factura del mes.</p>
        </div>
      </div>
      <Mensaje {...p} />
      {!p.bajas && productos.length < PRODUCTOS_HABITUALES.length && (
        <form action={anadirHabituales} className="tarjeta">
          <h2>Lista completa de productos de piscina</h2>
          <p className="suave" style={{ marginTop: 0 }}>Añade de una vez los {PRODUCTOS_HABITUALES.length} productos de piscina que falten (cloro, pH, floculante, sal, filtración, reactivos, recambios…). Luego pones tus precios y das de baja los que no uses.</p>
          <button type="submit">Añadir los que faltan</button>
        </form>
      )}
      <form action={guardarProducto} className="tarjeta">
        <h2>{editando ? `Editar «${editando.nombre}»` : "Nuevo producto"}</h2>
        <Campos key={editando?.id ?? "nuevo"} p={editando} />
        <div className="acciones">
          <button type="submit">{editando ? "Guardar" : "Añadir"}</button>
          {editando && <Link className="boton secundario" href="/productos">Cancelar</Link>}
        </div>
      </form>
      <div className="tabla">
        <table>
          <thead><tr><th>Producto</th><th className="num">Precio</th><th className="ocultar-movil">IVA</th><th className="ocultar-movil">Cobro</th><th></th></tr></thead>
          <tbody>
            {productos.map((x) => (
              <tr key={x.id}>
                <td><Link className="fila" href={`/productos?editar=${x.id}`}>{x.nombre}</Link><div className="suave pequeno">por {x.unidad}</div></td>
                <td className="num">{x.precio != null ? verEuros(x.precio) : "—"}</td>
                <td className="ocultar-movil">{Number(x.ivaPct)} %</td>
                <td className="ocultar-movil suave">{x.facturable ? "Aparte" : "Incluido en la cuota"}</td>
                <td className="num">
                  <form action={cambiarActivo}>
                    <input type="hidden" name="id" value={x.id} />
                    <input type="hidden" name="activo" value={x.activo ? "0" : "1"} />
                    <button className="secundario pequeno" type="submit">{x.activo ? "Dar de baja" : "Reactivar"}</button>
                  </form>
                </td>
              </tr>
            ))}
            {!productos.length && <tr><td colSpan={5} className="vacio"><strong>Sin productos</strong>Añade los que usáis: cloro, pH minorador, floculante, sal…</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="pequeno"><Link href={p.bajas ? "/productos" : "/productos?bajas=1"}>{p.bajas ? "Ver productos activos" : "Ver dados de baja"}</Link></p>
    </>
  );
}

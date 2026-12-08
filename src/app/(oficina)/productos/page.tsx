import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { verEuros } from "@/lib/piscinas";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { anadirHabituales, apuntarStock, cambiarActivo, guardarProducto } from "./acciones";
import { existencias, verCantidad } from "@/lib/stock/existencias";
import { verFecha } from "@/lib/formularios";
import { PRODUCTOS_HABITUALES } from "@/lib/visitas/productos-habituales";
import { ElegirProducto } from "./ElegirProducto";

export const metadata: Metadata = { title: "Productos" };

type Prod = { id?: string; nombre?: string; unidad?: string; precio?: unknown; ivaPct?: unknown; facturable?: boolean; stockMinimo?: unknown };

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
      <label>Avisar de reponer al bajar de (opcional)<input name="stockMinimo" inputMode="decimal" defaultValue={p?.stockMinimo != null ? String(p.stockMinimo).replace(".", ",") : ""} placeholder="Ej.: 10" /></label>
      <label className="check"><input type="checkbox" name="facturable" defaultChecked={p?.facturable ?? true} /> Se cobra aparte de la cuota</label>
    </div>
  );
}

export default async function Productos({ searchParams }: { searchParams: Promise<ParamsMensaje & { editar?: string; bajas?: string; stock?: string }> }) {
  await requerir(...OFICINA);
  const p = await searchParams;
  const productos = await db.producto.findMany({ where: { activo: !p.bajas }, orderBy: { nombre: "asc" } });
  const editando = p.editar ? productos.find((x) => x.id === p.editar) : undefined;
  const ex = await existencias();
  const reponer = productos.filter((x) => ex.get(x.id)?.reponer).length;
  if (p.stock) return <Almacen productos={productos} ex={ex} reponer={reponer} p={p} />;
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Productos</h1>
          <p className="suave">Lo que el técnico anota en el parte. Los que se cobran aparte saldrán en la factura del mes.</p>
        </div>
      </div>
      <Mensaje {...p} />
      <Pestanas almacen={false} reponer={reponer} />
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
          <thead><tr><th>Producto</th><th className="num">Precio</th><th className="num ocultar-movil">Existencias</th><th className="ocultar-movil">IVA</th><th className="ocultar-movil">Cobro</th><th></th></tr></thead>
          <tbody>
            {productos.map((x) => (
              <tr key={x.id}>
                <td><Link className="fila" href={`/productos?editar=${x.id}`}>{x.nombre}</Link><div className="suave pequeno">por {x.unidad}</div></td>
                <td className="num">{x.precio != null ? verEuros(x.precio) : "—"}</td>
                <td className="num ocultar-movil">{ex.has(x.id) ? <>{verCantidad(ex.get(x.id)!.stock)} {x.unidad}{ex.get(x.id)!.reponer && <> <span className="etiqueta error">Reponer</span></>}</> : <span className="suave">—</span>}</td>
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
            {!productos.length && <tr><td colSpan={6} className="vacio"><strong>Sin productos</strong>Añade los que usáis: cloro, pH minorador, floculante, sal…</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="pequeno"><Link href={p.bajas ? "/productos" : "/productos?bajas=1"}>{p.bajas ? "Ver productos activos" : "Ver dados de baja"}</Link></p>
    </>
  );
}

function Pestanas({ almacen, reponer }: { almacen: boolean; reponer: number }) {
  return (
    <nav className="pestanas" aria-label="Vista">
      <Link href="/productos" aria-current={!almacen ? "page" : undefined}>Catálogo</Link>
      <Link href="/productos?stock=1" aria-current={almacen ? "page" : undefined} className={reponer ? "con-alerta" : undefined}>
        Almacén{reponer ? ` (${reponer} para reponer)` : ""}
      </Link>
    </nav>
  );
}

type P = Awaited<ReturnType<typeof db.producto.findMany>>[number];

async function Almacen({ productos, ex, reponer, p }: { productos: P[]; ex: Awaited<ReturnType<typeof existencias>>; reponer: number; p: ParamsMensaje }) {
  const conStock = productos.filter((x) => ex.has(x.id)).sort((a, b) => Number(ex.get(b.id)!.reponer) - Number(ex.get(a.id)!.reponer) || a.nombre.localeCompare(b.nombre));
  const movimientos = await db.movimientoStock.findMany({ orderBy: { fecha: "desc" }, take: 30, include: { producto: { select: { nombre: true, unidad: true } } } });
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Productos</h1>
          <p className="suave">Existencias del almacén: apunta lo que compras y lo que gastan los técnicos se descuenta solo de los partes de visita.</p>
        </div>
      </div>
      <Mensaje {...p} />
      <Pestanas almacen reponer={reponer} />
      {reponer > 0 && <p className="mensaje error" role="alert">Hay {reponer} {reponer === 1 ? "producto" : "productos"} por reponer.</p>}
      <form action={apuntarStock} className="tarjeta">
        <h2>Apuntar en el almacén</h2>
        <div className="rejilla">
          <label>Producto
            <select name="productoId" required defaultValue="">
              <option value="" disabled>Elige…</option>
              {productos.map((x) => <option key={x.id} value={x.id}>{x.nombre} ({x.unidad})</option>)}
            </select>
          </label>
          <label>Qué es
            <select name="tipo" defaultValue="ENTRADA">
              <option value="ENTRADA">Entrada (compra o reposición)</option>
              <option value="AJUSTE">Recuento (lo que hay de verdad)</option>
            </select>
          </label>
          <label>Cantidad<input name="cantidad" inputMode="decimal" required placeholder="0" /></label>
          <label>Nota (opcional)<input name="nota" maxLength={200} placeholder="Proveedor, albarán…" /></label>
        </div>
        <p className="suave pequeno">El primer apunte de un producto empieza a llevar su stock: desde ese momento se descuenta lo que anotan los técnicos en los partes.</p>
        <div className="acciones"><button type="submit">Guardar</button></div>
      </form>
      <div className="tabla">
        <table>
          <thead><tr><th>Producto</th><th className="num">Existencias</th><th className="num ocultar-movil">Mínimo</th><th>Estado</th></tr></thead>
          <tbody>
            {conStock.map((x) => {
              const e = ex.get(x.id)!;
              return (
                <tr key={x.id}>
                  <td><Link className="fila" href={`/productos?editar=${x.id}`}>{x.nombre}</Link></td>
                  <td className="num">{verCantidad(e.stock)} {x.unidad}</td>
                  <td className="num ocultar-movil">{e.minimo != null ? `${verCantidad(e.minimo)} ${x.unidad}` : "—"}</td>
                  <td>{e.reponer ? <span className="etiqueta error">Reponer</span> : <span className="etiqueta ok">Bien</span>}</td>
                </tr>
              );
            })}
            {!conStock.length && <tr><td colSpan={4} className="vacio"><strong>Aún no llevas stock</strong>Apunta la primera entrada o un recuento de un producto.</td></tr>}
          </tbody>
        </table>
      </div>
      {movimientos.length > 0 && (
        <section className="tarjeta">
          <h2>Últimos apuntes</h2>
          <ul className="lista-simple pequeno">
            {movimientos.map((m) => (
              <li key={m.id}>
                {verFecha(m.fecha)} · {m.tipo === "ENTRADA" ? "Entrada" : "Recuento"} · <strong>{m.producto.nombre}</strong>{" "}
                {Number(m.cantidad) > 0 ? "+" : ""}{verCantidad(Number(m.cantidad))} {m.producto.unidad}
                {m.apuntadoPor && <span className="suave"> · {m.apuntadoPor}</span>}{m.nota && <span className="suave"> · {m.nota}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

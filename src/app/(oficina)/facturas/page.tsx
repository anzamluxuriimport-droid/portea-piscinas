import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { aInputMadrid, fechaMadrid, verFecha } from "@/lib/formularios";
import { centDe, euros } from "@/lib/facturacion/importes";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import type { Prisma } from "@/generated/prisma/client";
import { generarMes, nuevaFactura } from "./acciones";

export const metadata: Metadata = { title: "Facturas" };

const ESTADOS = { BORRADOR: "Borradores", EMITIDA: "Emitidas", ANULADA: "Anuladas" } as const;

export default async function Facturas({ searchParams }: { searchParams: Promise<ParamsMensaje & { estado?: string; q?: string; pendientes?: string; vencidas?: string }> }) {
  await requerir(...OFICINA);
  const p = await searchParams;
  const estado = p.estado && p.estado in ESTADOS ? (p.estado as keyof typeof ESTADOS) : undefined;
  const q = p.q?.trim();
  const inicioHoy = fechaMadrid(aInputMadrid(new Date(), true))!;
  const sinCobrar: Prisma.FacturaWhereInput = { estado: "EMITIDA", cobradaEn: null, tipo: { not: "R4" } };
  const vencida = (f: { estado: string; tipo: string; cobradaEn: Date | null; vencimiento: Date | null }) =>
    f.estado === "EMITIDA" && f.tipo !== "R4" && !f.cobradaEn && !!f.vencimiento && f.vencimiento < inicioHoy;
  const where: Prisma.FacturaWhereInput = {
    ...(estado ? { estado } : {}),
    ...(p.pendientes ? sinCobrar : {}),
    ...(p.vencidas ? { ...sinCobrar, vencimiento: { lt: inicioHoy } } : {}),
    ...(q ? { OR: [{ numSerie: { contains: q, mode: "insensitive" } }, { cliente: { nombre: { contains: q, mode: "insensitive" } } }] } : {}),
  };
  const [facturas, clientes, totales, totVencidas] = await Promise.all([
    db.factura.findMany({ where, orderBy: [{ fechaExpedicion: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }], take: 300, include: { cliente: { select: { nombre: true } } } }),
    db.cliente.findMany({ where: { activo: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
    db.factura.aggregate({ where: sinCobrar, _sum: { total: true }, _count: true }),
    db.factura.aggregate({ where: { ...sinCobrar, vencimiento: { lt: inicioHoy } }, _sum: { total: true }, _count: true }),
  ]);
  // mes anterior por defecto (lo normal es facturar a mes vencido)
  const hoy = aInputMadrid(new Date(), true);
  const [a, m] = hoy.split("-").map(Number);
  const anterior = m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Facturas</h1>
          <p className="suave">Cuotas mensuales y productos usados. Al emitirlas se numeran y quedan registradas (Verifactu): ya no se pueden cambiar.</p>
        </div>
      </div>
      <Mensaje {...p} />
      <div className="dos-columnas">
        <form action={generarMes} className="tarjeta">
          <h2>Facturar un mes</h2>
          <p className="suave pequeno" style={{ marginTop: 0 }}>Crea un borrador por cliente con la cuota de cada piscina y los productos cobrables de las visitas de ese mes que aún no se hayan facturado.</p>
          <div className="filtros" style={{ marginBottom: 0 }}>
            <input type="month" name="periodo" defaultValue={anterior} aria-label="Mes" required />
            <button type="submit">Crear borradores</button>
          </div>
        </form>
        <form action={nuevaFactura} className="tarjeta">
          <h2>Factura suelta</h2>
          <p className="suave pequeno" style={{ marginTop: 0 }}>Para una reparación, una puesta en marcha o un trabajo fuera de la cuota.</p>
          <div className="filtros" style={{ marginBottom: 0 }}>
            <select name="clienteId" required defaultValue="" aria-label="Cliente">
              <option value="" disabled>Cliente…</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <button className="secundario" type="submit">Crear</button>
          </div>
        </form>
      </div>
      <nav className="pestanas" aria-label="Estado">
        <Link href="/facturas" aria-current={!estado && !p.pendientes && !p.vencidas ? "page" : undefined}>Todas</Link>
        {Object.entries(ESTADOS).map(([k, v]) => <Link key={k} href={`/facturas?estado=${k}`} aria-current={estado === k ? "page" : undefined}>{v}</Link>)}
        <Link href="/facturas?pendientes=1" aria-current={p.pendientes ? "page" : undefined}>Pendientes de cobro ({totales._count} · {euros(centDe(totales._sum.total))})</Link>
        <Link href="/facturas?vencidas=1" aria-current={p.vencidas ? "page" : undefined} className={totVencidas._count ? "con-alerta" : undefined}>Vencidas ({totVencidas._count} · {euros(centDe(totVencidas._sum.total))})</Link>
      </nav>
      <form className="filtros" role="search">
        <input type="search" name="q" defaultValue={q} placeholder="Número o cliente" aria-label="Buscar" />
        {estado && <input type="hidden" name="estado" value={estado} />}
        {p.pendientes && <input type="hidden" name="pendientes" value="1" />}
        {p.vencidas && <input type="hidden" name="vencidas" value="1" />}
        <button className="secundario" type="submit">Buscar</button>
      </form>
      <div className="tabla">
        <table>
          <thead><tr><th>Número</th><th>Cliente</th><th className="ocultar-movil">Fecha</th><th className="num">Total</th><th>Estado</th></tr></thead>
          <tbody>
            {facturas.map((f) => (
              <tr key={f.id}>
                <td><Link className="fila" href={`/facturas/${f.id}`}>{f.numSerie ?? "Borrador"}</Link>{f.periodo && <div className="suave pequeno">{f.descripcion}</div>}</td>
                <td>{f.cliente.nombre}</td>
                <td className="ocultar-movil">{f.fechaExpedicion ? verFecha(f.fechaExpedicion, false) : "—"}</td>
                <td className="num">{euros(centDe(f.total))}</td>
                <td>
                  {f.estado === "BORRADOR" ? <span className="etiqueta">Borrador</span>
                    : f.estado === "ANULADA" ? <span className="etiqueta error">Anulada</span>
                    : f.cobradaEn ? <span className="etiqueta ok">Cobrada</span>
                    : vencida(f) ? <span className="etiqueta error" title={`Venció el ${verFecha(f.vencimiento!, false)}`}>Vencida</span>
                    : <span className="etiqueta aviso">Pendiente</span>}
                </td>
              </tr>
            ))}
            {!facturas.length && <tr><td colSpan={5} className="vacio"><strong>Sin facturas</strong>Crea los borradores del mes con el botón de arriba.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { aInputMadrid, fechaMadrid, verFecha } from "@/lib/formularios";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import type { Prisma } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Visitas" };

type Filtros = ParamsMensaje & { q?: string; tecnico?: string; desde?: string; hasta?: string; estado?: string };

/** Partes de visita guardados, con filtros por fechas, técnico, piscina y valores fuera de rango. */
export default async function Visitas({ searchParams }: { searchParams: Promise<Filtros> }) {
  await requerir(...OFICINA);
  const p = await searchParams;
  const hoy = new Date();
  const desdeTxt = p.desde || aInputMadrid(new Date(hoy.getTime() - 30 * 86400000), true);
  const hastaTxt = p.hasta || aInputMadrid(hoy, true);
  const desde = fechaMadrid(desdeTxt) ?? new Date(0);
  const hasta = new Date((fechaMadrid(hastaTxt) ?? hoy).getTime() + 86400000);
  const q = p.q?.trim();
  const where: Prisma.VisitaWhereInput = {
    fecha: { gte: desde, lt: hasta },
    ...(p.tecnico ? { tecnicoId: p.tecnico } : {}),
    ...(p.estado === "fuera" ? { fueraDeRango: true, anuladaEn: null } : p.estado === "cierre" ? { cierre: true, anuladaEn: null } : p.estado === "anuladas" ? { anuladaEn: { not: null } } : {}),
    ...(q
      ? { piscina: { OR: [{ nombre: { contains: q, mode: "insensitive" } }, { municipio: { contains: q, mode: "insensitive" } }, { cliente: { nombre: { contains: q, mode: "insensitive" } } }] } }
      : {}),
  };
  const [visitas, tecnicos] = await Promise.all([
    db.visita.findMany({
      where,
      orderBy: { fecha: "desc" },
      take: 300,
      include: {
        piscina: { select: { nombre: true, municipio: true, cliente: { select: { nombre: true } } } },
        tecnico: { select: { nombre: true, color: true } },
        _count: { select: { fotos: true } },
      },
    }),
    db.tecnico.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
  ]);
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Visitas</h1>
          <p className="suave">Partes guardados por los técnicos. No se pueden modificar: si uno tiene un error, se anula con el motivo.</p>
        </div>
      </div>
      <Mensaje {...p} />
      <form className="filtros" role="search">
        <input type="search" name="q" defaultValue={q} placeholder="Piscina, cliente o población" aria-label="Buscar" />
        <label className="pequeno">Desde<input type="date" name="desde" defaultValue={desdeTxt} /></label>
        <label className="pequeno">Hasta<input type="date" name="hasta" defaultValue={hastaTxt} /></label>
        <select name="tecnico" defaultValue={p.tecnico ?? ""} aria-label="Técnico">
          <option value="">Todos los técnicos</option>
          {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
        </select>
        <select name="estado" defaultValue={p.estado ?? ""} aria-label="Estado">
          <option value="">Todas</option>
          <option value="fuera">Fuera de rango</option>
          <option value="cierre">Cierre del vaso</option>
          <option value="anuladas">Anuladas</option>
        </select>
        <button className="secundario" type="submit">Filtrar</button>
      </form>
      <div className="tabla">
        <table>
          <thead>
            <tr><th>Fecha</th><th>Piscina</th><th className="ocultar-movil">Técnico</th><th>Estado</th><th className="num ocultar-movil">Fotos</th></tr>
          </thead>
          <tbody>
            {visitas.map((v) => (
              <tr key={v.id}>
                <td><Link className="fila" href={`/visitas/${v.id}`}>{verFecha(v.fecha)}</Link></td>
                <td>{v.piscina.nombre}<div className="suave pequeno">{v.piscina.cliente.nombre} · {v.piscina.municipio}</div></td>
                <td className="ocultar-movil">{v.tecnico?.nombre ?? "—"}</td>
                <td>
                  {v.anuladaEn ? <span className="etiqueta">Anulada</span>
                    : v.cierre ? <span className="etiqueta error">Cierre del vaso</span>
                    : v.fueraDeRango ? <span className="etiqueta aviso">Fuera de rango</span>
                    : <span className="etiqueta ok">Correcta</span>}
                </td>
                <td className="num ocultar-movil">{v._count.fotos}</td>
              </tr>
            ))}
            {!visitas.length && (
              <tr><td colSpan={5} className="vacio"><strong>Sin visitas</strong>No hay partes con estos filtros.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {visitas.length === 300 && <p className="suave pequeno">Se muestran las 300 más recientes. Acota las fechas para ver el resto.</p>}
    </>
  );
}

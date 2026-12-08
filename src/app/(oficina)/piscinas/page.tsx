import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { llevaLibroRegistro, TIPOS_PISCINA, TIPOS_PISCINA_CORTO, TRATAMIENTOS, verEuros, verVolumen } from "@/lib/piscinas";
import { DIAS_CORTO } from "@/lib/rutas";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { Icono } from "@/components/Iconos";
import type { Prisma } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Piscinas" };

type Filtros = ParamsMensaje & { q?: string; tipo?: string; ruta?: string; bajas?: string };

export default async function Piscinas({ searchParams }: { searchParams: Promise<Filtros> }) {
  await requerir(...OFICINA);
  const p = await searchParams;
  const q = p.q?.trim();
  const where: Prisma.PiscinaWhereInput = {
    activa: !p.bajas,
    ...(p.tipo && p.tipo in TIPOS_PISCINA ? { tipo: p.tipo as keyof typeof TIPOS_PISCINA } : {}),
    ...(p.ruta === "sin" ? { paradas: { none: {} } } : {}),
    ...(q
      ? {
          OR: [
            { nombre: { contains: q, mode: "insensitive" } },
            { direccion: { contains: q, mode: "insensitive" } },
            { municipio: { contains: q, mode: "insensitive" } },
            { codigoPostal: { startsWith: q } },
            { cliente: { nombre: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const [piscinas, sinRuta] = await Promise.all([
    db.piscina.findMany({
      where,
      orderBy: [{ municipio: "asc" }, { nombre: "asc" }],
      include: { cliente: { select: { id: true, nombre: true } }, paradas: { select: { diaSemana: true, tecnico: { select: { nombre: true, color: true } } }, orderBy: { diaSemana: "asc" } } },
      take: 1000,
    }),
    db.piscina.count({ where: { activa: true, paradas: { none: {} } } }),
  ]);
  const cuota = piscinas.reduce((s, x) => s + Number(x.precioMensual ?? 0), 0);
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Piscinas</h1>
          <p className="suave">
            {piscinas.length} {piscinas.length === 1 ? "piscina" : "piscinas"}
            {cuota > 0 && <> · {verEuros(cuota)}/mes en cuotas</>}
          </p>
        </div>
        <Link className="boton" href="/piscinas/nueva"><Icono.mas /> Nueva piscina</Link>
      </div>
      <Mensaje {...p} />
      {sinRuta > 0 && p.ruta !== "sin" && !p.bajas && (
        <p className="mensaje aviso">
          {sinRuta === 1 ? "Hay 1 piscina activa" : `Hay ${sinRuta} piscinas activas`} sin día de visita. <Link href="/piscinas?ruta=sin">Verlas</Link>
        </p>
      )}
      <form className="filtros" role="search">
        <input type="search" name="q" defaultValue={q} placeholder="Buscar por nombre, cliente, calle, población o CP…" aria-label="Buscar" />
        <select name="tipo" defaultValue={p.tipo ?? ""} aria-label="Tipo">
          <option value="">Todos los tipos</option>
          {Object.entries(TIPOS_PISCINA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="ruta" defaultValue={p.ruta ?? ""} aria-label="Ruta">
          <option value="">Con y sin ruta</option>
          <option value="sin">Sin día de visita</option>
        </select>
        {p.bajas && <input type="hidden" name="bajas" value="1" />}
        <button className="secundario" type="submit">Filtrar</button>
        <Link className="pequeno" href={p.bajas ? "/piscinas" : "/piscinas?bajas=1"} style={{ marginLeft: "auto", alignSelf: "center" }}>
          {p.bajas ? "Ver piscinas activas" : "Ver dadas de baja"}
        </Link>
      </form>
      <div className="tabla">
        <table>
          <thead>
            <tr><th>Piscina</th><th className="ocultar-movil">Población</th><th className="ocultar-movil">Tipo</th><th className="ocultar-movil">Agua</th><th>Visitas</th><th className="num ocultar-movil">Cuota</th></tr>
          </thead>
          <tbody>
            {piscinas.map((x) => (
              <tr key={x.id}>
                <td>
                  <Link className="fila" href={`/piscinas/${x.id}`}>{x.nombre}</Link>
                  <div className="suave pequeno">{x.cliente.nombre !== x.nombre ? `${x.cliente.nombre} · ` : ""}{x.direccion}</div>
                </td>
                <td className="ocultar-movil">{x.municipio}</td>
                <td className="ocultar-movil">
                  <span className="etiqueta">{TIPOS_PISCINA_CORTO[x.tipo]}</span>{" "}
                  {llevaLibroRegistro(x.tipo) && <span className="etiqueta agua" title="Lleva libro de registro de Sanidad (RD 742/2013)">Libro</span>}
                </td>
                <td className="ocultar-movil suave">{[verVolumen(x.volumenM3), TRATAMIENTOS[x.tratamiento]].filter(Boolean).join(" · ")}</td>
                <td>
                  {x.paradas.length ? (
                    <span style={{ display: "inline-flex", gap: 4, flexWrap: "wrap" }}>
                      {x.paradas.map((d) => (
                        <span key={d.diaSemana} className="etiqueta" title={d.tecnico.nombre}>
                          <span className="punto" style={{ background: d.tecnico.color }} />{DIAS_CORTO[d.diaSemana - 1]}
                        </span>
                      ))}
                    </span>
                  ) : x.activa ? <span className="etiqueta aviso">Sin ruta</span> : <span className="etiqueta error">De baja</span>}
                </td>
                <td className="num ocultar-movil">{verEuros(x.precioMensual)}</td>
              </tr>
            ))}
            {!piscinas.length && (
              <tr><td colSpan={6} className="vacio">
                {q || p.tipo || p.ruta ? <><strong>Sin resultados</strong>Prueba con otros filtros.</> : <><strong>Aún no hay piscinas</strong>Da de alta un cliente y su piscina para empezar.</>}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

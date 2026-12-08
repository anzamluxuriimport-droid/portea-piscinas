import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { CANALES_AVISO, TIPOS_CLIENTE } from "@/lib/piscinas";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { Icono } from "@/components/Iconos";
import type { Prisma } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Clientes" };

export default async function Clientes({ searchParams }: { searchParams: Promise<ParamsMensaje & { q?: string; tipo?: string; bajas?: string }> }) {
  await requerir(...OFICINA);
  const p = await searchParams;
  const q = p.q?.trim();
  const where: Prisma.ClienteWhereInput = {
    activo: p.bajas ? false : true,
    ...(p.tipo && p.tipo in TIPOS_CLIENTE ? { tipo: p.tipo as keyof typeof TIPOS_CLIENTE } : {}),
    ...(q
      ? {
          OR: [
            { nombre: { contains: q, mode: "insensitive" } },
            { contacto: { contains: q, mode: "insensitive" } },
            { telefono: { contains: q } },
            { email: { contains: q, mode: "insensitive" } },
            { piscinas: { some: { OR: [{ municipio: { contains: q, mode: "insensitive" } }, { direccion: { contains: q, mode: "insensitive" } }] } } },
          ],
        }
      : {}),
  };
  const clientes = await db.cliente.findMany({
    where,
    orderBy: { nombre: "asc" },
    include: { piscinas: { where: { activa: true }, select: { municipio: true } } },
    take: 500,
  });
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Clientes</h1>
          <p className="suave">Propietarios, comunidades y hoteles: a quién se avisa y a quién se factura.</p>
        </div>
        <Link className="boton" href="/clientes/nuevo"><Icono.mas /> Nuevo cliente</Link>
      </div>
      <Mensaje {...p} />
      <form className="filtros" role="search">
        <input type="search" name="q" defaultValue={q} placeholder="Buscar por nombre, teléfono, población…" aria-label="Buscar" />
        <select name="tipo" defaultValue={p.tipo ?? ""} aria-label="Tipo">
          <option value="">Todos los tipos</option>
          {Object.entries(TIPOS_CLIENTE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {p.bajas && <input type="hidden" name="bajas" value="1" />}
        <button className="secundario" type="submit">Buscar</button>
        <Link className="pequeno" href={p.bajas ? "/clientes" : "/clientes?bajas=1"} style={{ marginLeft: "auto", alignSelf: "center" }}>
          {p.bajas ? "Ver clientes activos" : "Ver dados de baja"}
        </Link>
      </form>
      <div className="tabla">
        <table>
          <thead>
            <tr><th>Cliente</th><th className="ocultar-movil">Tipo</th><th className="ocultar-movil">Teléfono</th><th className="ocultar-movil">Aviso</th><th className="num">Piscinas</th></tr>
          </thead>
          <tbody>
            {clientes.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link className="fila" href={`/clientes/${c.id}`}>{c.nombre}</Link>
                  <div className="suave pequeno">{[...new Set(c.piscinas.map((x) => x.municipio))].join(", ") || c.contacto}</div>
                </td>
                <td className="ocultar-movil"><span className="etiqueta">{TIPOS_CLIENTE[c.tipo]}</span></td>
                <td className="ocultar-movil">{c.telefono}</td>
                <td className="ocultar-movil suave">{CANALES_AVISO[c.avisoPor]}</td>
                <td className="num">{c.piscinas.length}</td>
              </tr>
            ))}
            {!clientes.length && (
              <tr><td colSpan={5} className="vacio">
                {q || p.tipo ? <><strong>Sin resultados</strong>Prueba con otra búsqueda.</> : <><strong>Aún no hay clientes</strong>Da de alta el primero y, justo después, su piscina.</>}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

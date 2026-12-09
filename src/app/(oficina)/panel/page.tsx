import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { empresaActual } from "@/lib/empresa/contexto";
import { DIAS, diaSemanaMadrid } from "@/lib/rutas";
import { verEuros } from "@/lib/piscinas";
import { aInputMadrid, fechaMadrid, verFecha } from "@/lib/formularios";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { Icono } from "@/components/Iconos";
import { paraReponer, verCantidad } from "@/lib/stock/existencias";

export const metadata: Metadata = { title: "Panel" };

export default async function Panel({ searchParams }: { searchParams: Promise<ParamsMensaje> }) {
  const s = await requerir(...OFICINA);
  const p = await searchParams;
  const hoy = diaSemanaMadrid();
  const [empresa, clientes, piscinas, sinRuta, tecnicos, paradasHoy, cuotas, totalParadas] = await Promise.all([
    db.empresa.findUnique({ where: { id: await empresaActual() }, select: { razonSocial: true, nif: true, latitud: true } }),
    db.cliente.count({ where: { activo: true } }),
    db.piscina.count({ where: { activa: true } }),
    db.piscina.count({ where: { activa: true, paradas: { none: {} } } }),
    db.tecnico.findMany({ where: { activo: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true, color: true } }),
    db.paradaRuta.findMany({
      where: { diaSemana: hoy },
      orderBy: [{ orden: "asc" }],
      select: { tecnicoId: true, piscina: { select: { id: true, nombre: true, municipio: true } } },
    }),
    db.piscina.aggregate({ where: { activa: true }, _sum: { precioMensual: true } }),
    db.paradaRuta.count(),
  ]);
  const hace7 = new Date(Date.now() - 7 * 86400000);
  const hace8 = new Date(Date.now() - 8 * 86400000);
  const inicioHoy = fechaMadrid(aInputMadrid(new Date(), true))!;
  const [malas, hechasHoy, hayVisitas, sinVisitar, vencidas, reponer, sinNotificar] = await Promise.all([
    db.visita.findMany({
      where: { fecha: { gte: hace7 }, fueraDeRango: true, anuladaEn: null },
      orderBy: { fecha: "desc" },
      take: 8,
      select: { id: true, fecha: true, cierre: true, piscina: { select: { nombre: true, municipio: true } } },
    }),
    db.visita.count({ where: { fecha: { gte: inicioHoy }, anuladaEn: null } }),
    db.visita.count({ take: 1 }),
    db.piscina.findMany({
      where: { activa: true, paradas: { some: {} }, visitas: { none: { fecha: { gte: hace8 }, anuladaEn: null } } },
      orderBy: { nombre: "asc" },
      take: 6,
      select: { id: true, nombre: true, municipio: true },
    }),
    db.factura.findMany({
      where: { estado: "EMITIDA", tipo: { not: "R4" }, cobradaEn: null, vencimiento: { lt: inicioHoy } },
      orderBy: { vencimiento: "asc" },
      take: 6,
      select: { id: true, numSerie: true, total: true, vencimiento: true, cliente: { select: { nombre: true } } },
    }),
    paraReponer(),
    db.incidencia.findMany({
      where: { notificadaEn: null },
      orderBy: { fecha: "asc" },
      take: 5,
      select: { id: true, fecha: true, piscina: { select: { id: true, nombre: true } } },
    }),
  ]);
  const pasos = [
    { hecho: Boolean(empresa?.nif), texto: "Rellena los datos de tu empresa y la base de las rutas", href: "/empresa" },
    { hecho: tecnicos.length > 0, texto: "Da de alta a los técnicos", href: "/tecnicos" },
    { hecho: clientes > 0, texto: "Añade tus clientes", href: "/clientes/nuevo" },
    { hecho: piscinas > 0, texto: "Añade sus piscinas con los días de visita", href: "/piscinas/nueva" },
    { hecho: totalParadas > 0, texto: "Ordena las rutas de cada día en el mapa", href: "/rutas" },
  ];
  const pendientes = pasos.filter((x) => !x.hecho).length;
  const primerNombre = s.nombre.split(" ")[0];
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Hola, {primerNombre}</h1>
          <p className="suave">{DIAS[hoy - 1]}, {new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "long" }).format(new Date())}{empresa?.razonSocial ? ` · ${empresa.razonSocial}` : ""}</p>
        </div>
        <Link className="boton" href="/clientes/nuevo"><Icono.mas /> Nuevo cliente</Link>
      </div>
      <Mensaje {...p} />
      {sinNotificar.length > 0 && (
        <div className="mensaje error" role="alert">
          <strong>Incidencias sin notificar a Sanidad (RD 742/2013, art. 13):</strong>{" "}
          {sinNotificar.map((x, i) => (
            <span key={x.id}>{i ? ", " : ""}<Link href={`/piscinas/${x.piscina.id}#incidencias`}>{x.piscina.nombre}</Link> ({verFecha(x.fecha, false)})</span>
          ))}
        </div>
      )}

      <div className="cifras">
        <Link className="cifra" href="/rutas"><strong>{hechasHoy}/{paradasHoy.length}</strong>visitas hechas hoy</Link>
        <Link className="cifra" href="/piscinas"><strong>{piscinas}</strong>piscinas activas</Link>
        <Link className="cifra" href="/clientes"><strong>{clientes}</strong>clientes</Link>
        <Link className="cifra" href="/piscinas?ruta=sin"><strong style={sinRuta ? { color: "var(--aviso)" } : undefined}>{sinRuta}</strong>sin día de visita</Link>
        <div className="cifra"><strong>{verEuros(Number(cuotas._sum.precioMensual ?? 0))}</strong>en cuotas al mes</div>
      </div>

      <div className="dos-columnas">
        <section className="tarjeta">
          <div className="tarjeta-cabecera">
            <h2>Rutas de hoy</h2>
            <Link className="pequeno" href="/rutas">Todas las rutas</Link>
          </div>
          {tecnicos.length === 0 ? (
            <p className="suave">Aún no hay técnicos.</p>
          ) : (
            tecnicos.map((t) => {
              const suyas = paradasHoy.filter((x) => x.tecnicoId === t.id);
              return (
                <div key={t.id} style={{ marginBottom: 14 }}>
                  <Link href={`/rutas?tecnico=${t.id}&dia=${hoy}`} style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 650, color: "var(--texto)" }}>
                    <span className="punto" style={{ background: t.color }} />{t.nombre}
                    <span className="suave pequeno" style={{ fontWeight: 400 }}>· {suyas.length} {suyas.length === 1 ? "visita" : "visitas"}</span>
                  </Link>
                  {suyas.length > 0 && (
                    <p className="suave pequeno" style={{ margin: "4px 0 0 18px" }}>
                      {suyas.slice(0, 6).map((x) => `${x.piscina.nombre} (${x.piscina.municipio})`).join(" → ")}{suyas.length > 6 ? ` y ${suyas.length - 6} más` : ""}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </section>

        {pendientes > 0 ? (
          <section className="tarjeta">
            <h2>Primeros pasos</h2>
            <ol className="paradas">
              {pasos.map((x, i) => (
                <li key={x.href} className="parada">
                  <span className="numero" style={{ background: x.hecho ? "var(--ok)" : "var(--borde-fuerte)" }}>{x.hecho ? "✓" : i + 1}</span>
                  <div className="datos">
                    {x.hecho ? <span style={{ textDecoration: "line-through" }}>{x.texto}</span> : <Link href={x.href}><strong style={{ whiteSpace: "normal" }}>{x.texto}</strong></Link>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : (
          <section className="tarjeta">
            <div className="tarjeta-cabecera">
              <h2>Avisos</h2>
              <Link className="pequeno" href="/visitas?estado=fuera">Ver partes</Link>
            </div>
            {vencidas.length > 0 && (
              <>
                <h3 className="pequeno">Facturas vencidas sin cobrar</h3>
                <ul className="lista-simple">
                  {vencidas.map((f) => (
                    <li key={f.id}><Link href={`/facturas/${f.id}`}>{f.numSerie}</Link> <span className="suave pequeno">{f.cliente.nombre} · {verEuros(f.total)} · venció el {verFecha(f.vencimiento, false)}</span></li>
                  ))}
                </ul>
              </>
            )}
            {reponer.length > 0 && (
              <>
                <h3 className="pequeno">Productos por reponer</h3>
                <ul className="lista-simple">
                  {reponer.slice(0, 6).map((x) => (
                    <li key={x.id}><Link href="/productos?stock=1">{x.nombre}</Link> <span className="suave pequeno">quedan {verCantidad(x.stock)} {x.unidad}</span></li>
                  ))}
                </ul>
              </>
            )}
            {malas.length === 0 && vencidas.length === 0 && reponer.length === 0 && (!hayVisitas || sinVisitar.length === 0) && <p className="suave">Todo en orden: sin valores fuera de rango esta semana.</p>}
            {malas.length > 0 && (
              <>
                <h3 className="pequeno">Agua fuera de rango (7 días)</h3>
                <ul className="lista-simple">
                  {malas.map((v) => (
                    <li key={v.id}>
                      <Link href={`/visitas/${v.id}`}>{v.piscina.nombre}</Link> <span className="suave pequeno">{v.piscina.municipio} · {verFecha(v.fecha, false)}</span>{" "}
                      {v.cierre ? <span className="etiqueta error">Cierre</span> : <span className="etiqueta aviso">Fuera de rango</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {hayVisitas > 0 && sinVisitar.length > 0 && (
              <>
                <h3 className="pequeno">Con ruta y sin visita en 8 días</h3>
                <ul className="lista-simple">
                  {sinVisitar.map((x) => <li key={x.id}><Link href={`/piscinas/${x.id}`}>{x.nombre}</Link> <span className="suave pequeno">{x.municipio}</span></li>)}
                </ul>
              </>
            )}
          </section>
        )}
      </div>
    </>
  );
}

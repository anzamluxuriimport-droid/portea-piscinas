import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { empresaActual } from "@/lib/empresa/contexto";
import { DIAS, diaSemanaMadrid, enlacesGoogleMaps, kmRecorrido } from "@/lib/rutas";
import { TIPOS_PISCINA_CORTO, verVolumen } from "@/lib/piscinas";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { Icono } from "@/components/Iconos";
import { MapaRuta } from "@/components/MapaRuta";
import { anadirParada, copiarRuta, moverParada, ordenarRuta, quitarParada } from "./acciones";

export const metadata: Metadata = { title: "Rutas" };

export default async function Rutas({ searchParams }: { searchParams: Promise<ParamsMensaje & { tecnico?: string; dia?: string }> }) {
  await requerir(...OFICINA);
  const p = await searchParams;
  const [tecnicos, conteo, empresa] = await Promise.all([
    db.tecnico.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }),
    db.paradaRuta.groupBy({ by: ["tecnicoId", "diaSemana"], _count: { _all: true } }),
    db.empresa.findUnique({ where: { id: await empresaActual() }, select: { latitud: true, longitud: true } }),
  ]);
  const hoy = diaSemanaMadrid();

  if (!tecnicos.length) {
    return (
      <>
        <div className="cabecera"><div><h1>Rutas</h1></div></div>
        <div className="tarjeta vacio">
          <strong>Primero, los técnicos</strong>
          <p>Cada ruta es de un técnico y un día de la semana. <Link href="/tecnicos">Da de alta el primer técnico</Link>.</p>
        </div>
      </>
    );
  }

  const tecnico = tecnicos.find((t) => t.id === p.tecnico) ?? tecnicos[0];
  const diaPedido = Number(p.dia);
  const dia = Number.isInteger(diaPedido) && diaPedido >= 1 && diaPedido <= 7 ? diaPedido : hoy;
  const n = (t: string, d: number) => conteo.find((c) => c.tecnicoId === t && c.diaSemana === d)?._count._all ?? 0;

  const [paradas, libres] = await Promise.all([
    db.paradaRuta.findMany({
      where: { tecnicoId: tecnico.id, diaSemana: dia },
      orderBy: [{ orden: "asc" }, { createdAt: "asc" }],
      include: { piscina: { include: { cliente: { select: { nombre: true } } } } },
    }),
    // piscinas que se pueden añadir: activas y que ese día no visita este técnico
    db.piscina.findMany({
      where: { activa: true, paradas: { none: { diaSemana: dia, tecnicoId: tecnico.id } } },
      orderBy: [{ municipio: "asc" }, { nombre: "asc" }],
      select: { id: true, nombre: true, municipio: true, paradas: { where: { diaSemana: dia }, select: { tecnico: { select: { nombre: true } } } } },
    }),
  ]);
  const base = empresa?.latitud != null && empresa.longitud != null ? { lat: empresa.latitud, lng: empresa.longitud } : null;
  const enMapa = paradas.filter((x) => x.piscina.latitud != null && x.piscina.longitud != null);
  const km = kmRecorrido(enMapa.map((x) => ({ lat: x.piscina.latitud!, lng: x.piscina.longitud! })), base);
  const google = enlacesGoogleMaps(paradas.map((x) => ({ ...x.piscina, lat: x.piscina.latitud, lng: x.piscina.longitud })));
  const oculto = (
    <>
      <input type="hidden" name="tecnicoId" value={tecnico.id} />
      <input type="hidden" name="dia" value={dia} />
    </>
  );
  const sinRuta = libres.filter((l) => !l.paradas.length);
  const deOtro = libres.filter((l) => l.paradas.length);

  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Rutas</h1>
          <p className="suave">Qué piscinas visita cada técnico cada día de la semana, y en qué orden.</p>
        </div>
      </div>
      <Mensaje {...p} />

      <div className="tabla">
        <table className="semana">
          <thead>
            <tr>
              <th>Técnico</th>
              {DIAS.map((d, i) => <th key={d} className={i + 1 === hoy ? "hoy" : undefined}>{d.slice(0, 3)}{i + 1 === hoy ? " · hoy" : ""}</th>)}
            </tr>
          </thead>
          <tbody>
            {tecnicos.map((t) => (
              <tr key={t.id}>
                <td><span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600 }}><span className="punto" style={{ background: t.color }} />{t.nombre}</span></td>
                {DIAS.map((d, i) => {
                  const c = n(t.id, i + 1);
                  const activa = t.id === tecnico.id && i + 1 === dia;
                  return (
                    <td key={d}>
                      <Link
                        className={`celda${activa ? " activa" : ""}${c ? "" : " vacia"}`}
                        href={`/rutas?tecnico=${t.id}&dia=${i + 1}`}
                        aria-label={`${t.nombre}, ${d}: ${c} piscinas`}
                        aria-current={activa ? "true" : undefined}
                      >
                        {c || "—"}
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="dos-columnas">
        <section className="tarjeta">
          <div className="tarjeta-cabecera">
            <div>
              <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}><span className="punto" style={{ background: tecnico.color }} />{tecnico.nombre} · {DIAS[dia - 1]}</h2>
              <span className="suave pequeno">
                {paradas.length} {paradas.length === 1 ? "piscina" : "piscinas"}
                {enMapa.length > 1 && <> · unos {Math.round(km * 1.3)} km {base ? "desde la base" : ""} (aprox.)</>}
              </span>
            </div>
            {paradas.length > 1 && (
              <form action={ordenarRuta}>
                {oculto}
                <button className="secundario pequeno" type="submit" title="Ordena las visitas para hacer menos kilómetros"><Icono.varita /> Ordenar por cercanía</button>
              </form>
            )}
          </div>

          {paradas.length ? (
            <ol className="paradas">
              {paradas.map((x, i) => (
                <li key={x.id} className="parada">
                  <span className="numero" style={{ background: tecnico.color }}>{i + 1}</span>
                  <div className="datos">
                    <Link href={`/piscinas/${x.piscina.id}`}><strong>{x.piscina.nombre}</strong></Link>
                    <span>
                      {x.piscina.direccion}, {x.piscina.municipio} · {TIPOS_PISCINA_CORTO[x.piscina.tipo]}
                      {x.piscina.volumenM3 ? ` · ${verVolumen(x.piscina.volumenM3)}` : ""}
                      {x.piscina.latitud == null && <> · <span className="etiqueta aviso">sin mapa</span></>}
                    </span>
                  </div>
                  <div className="botones">
                    <form action={moverParada}>
                      {oculto}<input type="hidden" name="id" value={x.id} /><input type="hidden" name="direccion" value="arriba" />
                      <button className="secundario icono" type="submit" disabled={i === 0} aria-label="Subir"><Icono.arriba /></button>
                    </form>
                    <form action={moverParada}>
                      {oculto}<input type="hidden" name="id" value={x.id} /><input type="hidden" name="direccion" value="abajo" />
                      <button className="secundario icono" type="submit" disabled={i === paradas.length - 1} aria-label="Bajar"><Icono.abajo /></button>
                    </form>
                    <form action={quitarParada}>
                      {oculto}<input type="hidden" name="id" value={x.id} />
                      <button className="secundario icono" type="submit" aria-label={`Quitar ${x.piscina.nombre} de esta ruta`}><Icono.quitar /></button>
                    </form>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="vacio"><strong>Sin visitas este día</strong>Añade piscinas a la ruta de {tecnico.nombre} para los {DIAS[dia - 1].toLowerCase()}.</p>
          )}

          {libres.length > 0 && (
            <form action={anadirParada} className="acciones" style={{ borderTop: "1px solid var(--borde)", paddingTop: 16 }}>
              {oculto}
              <select name="piscinaId" required aria-label="Piscina para añadir" style={{ flex: 1, minWidth: 220 }} defaultValue="">
                <option value="" disabled>Añadir una piscina…</option>
                {sinRuta.length > 0 && (
                  <optgroup label="Sin visita este día">
                    {sinRuta.map((l) => <option key={l.id} value={l.id}>{l.nombre} · {l.municipio}</option>)}
                  </optgroup>
                )}
                {deOtro.length > 0 && (
                  <optgroup label="La visita otro técnico este día (pasa a este)">
                    {deOtro.map((l) => <option key={l.id} value={l.id}>{l.nombre} · {l.municipio} ({l.paradas[0].tecnico.nombre})</option>)}
                  </optgroup>
                )}
              </select>
              <button type="submit"><Icono.mas /> Añadir</button>
            </form>
          )}

          {paradas.length > 0 && (
            <div className="acciones">
              {google.map((g, i) => (
                <a key={g} className="boton secundario pequeno" href={g} target="_blank" rel="noopener">
                  <Icono.navegar /> {google.length > 1 ? `Google Maps (tramo ${i + 1})` : "Abrir en Google Maps"}
                </a>
              ))}
              <form action={copiarRuta} style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
                {oculto}
                <select name="destino" aria-label="Copiar a otro día" defaultValue="" required className="pequeno" style={{ minHeight: 34, padding: "4px 10px", width: "auto" }}>
                  <option value="" disabled>Copiar a…</option>
                  {DIAS.map((d, i) => i + 1 !== dia && <option key={d} value={i + 1}>{d}</option>)}
                </select>
                <button className="secundario pequeno" type="submit">Copiar</button>
              </form>
            </div>
          )}
        </section>

        <div>
          {enMapa.length || base ? (
            <MapaRuta
              puntos={enMapa.map((x) => ({
                id: x.id,
                nombre: x.piscina.nombre,
                lat: x.piscina.latitud!,
                lng: x.piscina.longitud!,
                color: tecnico.color,
                etiqueta: String(paradas.indexOf(x) + 1),
                detalle: `${x.piscina.direccion}, ${x.piscina.municipio}`,
              }))}
              base={base}
              linea
            />
          ) : (
            <div className="mapa" style={{ display: "grid", placeItems: "center", color: "var(--suave)", padding: 24, textAlign: "center" }}>
              Las piscinas de esta ruta saldrán aquí, numeradas en orden.
            </div>
          )}
          {!base && (
            <p className="suave pequeno" style={{ marginTop: 8 }}>
              Consejo: pon la dirección de tu almacén en <Link href="/empresa">Empresa</Link> para que las rutas salgan desde allí.
            </p>
          )}
        </div>
      </div>
    </>
  );
}

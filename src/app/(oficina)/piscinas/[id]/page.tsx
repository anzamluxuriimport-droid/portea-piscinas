import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { llevaLibroRegistro, TIPOS_PISCINA, TRATAMIENTOS, UBICACIONES, verEuros, verVolumen } from "@/lib/piscinas";
import { enlaceGoogleMapsPunto, nombreDia } from "@/lib/rutas";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { Icono } from "@/components/Iconos";
import { MapaRuta } from "@/components/MapaRuta";
import { aInputMadrid, verFecha } from "@/lib/formularios";
import { CamposPiscina } from "../FormPiscina";
import { bajaPiscina, borrarFotoEquipo, guardarPiscina } from "../acciones";
import { SubirFotosEquipo } from "@/components/piscinas/SubirFotosEquipo";
import { listasFormulario } from "../datos";
import { ACCIONES_INCIDENCIA, SEXOS, TIPOS_INCIDENCIA, tipoRD } from "@/lib/sanidad/normativa";
import { borrarIncidencia, crearIncidencia, marcarNotificada } from "../../incidencias/acciones";

export const metadata: Metadata = { title: "Piscina" };

export default async function FichaPiscina({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<ParamsMensaje & { editar?: string }> }) {
  await requerir(...OFICINA);
  const [{ id }, p] = await Promise.all([params, searchParams]);
  const x = await db.piscina.findUnique({
    where: { id },
    include: { cliente: true, paradas: { orderBy: { diaSemana: "asc" }, include: { tecnico: { select: { id: true, nombre: true, color: true } } } } },
  });
  if (!x) notFound();
  const fotos = await db.fotoPiscina.findMany({ where: { piscinaId: x.id }, orderBy: { createdAt: "asc" } });
  const visitas = await db.visita.findMany({ where: { piscinaId: x.id }, orderBy: { fecha: "desc" }, take: 8, include: { tecnico: { select: { nombre: true } } } });
  const incidencias = await db.incidencia.findMany({ where: { piscinaId: x.id }, orderBy: { fecha: "desc" }, take: 20 });
  const dias = new Map(x.paradas.map((d) => [d.diaSemana, d.tecnicoId]));
  const listas = p.editar ? await listasFormulario(x.paradas.map((d) => d.tecnicoId)) : null;
  const situada = x.latitud != null && x.longitud != null;
  return (
    <>
      <div className="cabecera">
        <div>
          <div className="migas"><Link href="/piscinas">Piscinas</Link> / <Link href={`/clientes/${x.cliente.id}`}>{x.cliente.nombre}</Link> /</div>
          <h1>{x.nombre} {!x.activa && <span className="etiqueta error">De baja</span>}</h1>
          <p className="suave">{x.direccion}, {x.codigoPostal} {x.municipio} ({x.provincia})</p>
        </div>
        <div className="acciones" style={{ marginTop: 0 }}>
          <a className="boton secundario" href={enlaceGoogleMapsPunto({ ...x, lat: x.latitud, lng: x.longitud })} target="_blank" rel="noopener"><Icono.navegar /> Cómo llegar</a>
          {!p.editar && <Link className="boton secundario" href={`/piscinas/${x.id}?editar=1`}>Editar</Link>}
        </div>
      </div>
      <Mensaje {...p} />

      {listas ? (
        <form action={guardarPiscina} className="tarjeta">
          <input type="hidden" name="id" value={x.id} />
          <CamposPiscina p={x} clientes={listas.clientes} tecnicos={listas.tecnicos} dias={dias} />
          <div className="acciones">
            <button type="submit">Guardar</button>
            <Link className="boton secundario" href={`/piscinas/${x.id}`}>Cancelar</Link>
          </div>
        </form>
      ) : (
        <div className="dos-columnas">
          <div>
            <section className="tarjeta">
              <h2>Ficha</h2>
              <dl className="ficha">
                <dt>Tipo</dt>
                <dd>
                  {TIPOS_PISCINA[x.tipo]} · {UBICACIONES[x.ubicacion]}
                  {llevaLibroRegistro(x.tipo) && <div><span className="etiqueta agua" style={{ marginTop: 4 }}>Libro de registro de Sanidad (RD 742/2013)</span></div>}
                </dd>
                <dt>Volumen</dt><dd>{verVolumen(x.volumenM3) || "—"}</dd>
                <dt>Tratamiento</dt><dd>{TRATAMIENTOS[x.tratamiento]}</dd>
                <dt>Cuota</dt><dd>{x.precioMensual != null ? `${verEuros(x.precioMensual)}/mes + IVA` : "—"}</dd>
                <dt>Equipo</dt><dd style={{ whiteSpace: "pre-line" }}>{x.equipo || "—"}</dd>
                <dt>Acceso</dt><dd style={{ whiteSpace: "pre-line" }}>{x.acceso || "—"}</dd>
                {x.notas && (<><dt>Notas</dt><dd style={{ whiteSpace: "pre-line" }}>{x.notas}</dd></>)}
                <dt>Cliente</dt><dd><Link href={`/clientes/${x.cliente.id}`}>{x.cliente.nombre}</Link>{x.cliente.telefono ? ` · ${x.cliente.telefono}` : ""}</dd>
              </dl>
            </section>
            <section className="tarjeta">
              <div className="tarjeta-cabecera">
                <h2>Días de visita</h2>
                {x.activa && <Link className="pequeno" href={`/piscinas/${x.id}?editar=1`}>Cambiar</Link>}
              </div>
              {x.paradas.length ? (
                <ul className="paradas">
                  {x.paradas.map((d) => (
                    <li key={d.id} className="parada">
                      <span className="numero" style={{ background: d.tecnico.color }}>{nombreDia(d.diaSemana).slice(0, 2)}</span>
                      <div className="datos"><strong>{nombreDia(d.diaSemana)}</strong><span>{d.tecnico.nombre} · parada {d.orden}</span></div>
                      <Link className="boton secundario pequeno" href={`/rutas?tecnico=${d.tecnico.id}&dia=${d.diaSemana}`}>Ver ruta</Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="suave">{x.activa ? "Aún no tiene días de visita." : "Dada de baja: no sale en ninguna ruta."}</p>
              )}
            </section>
            <section className="tarjeta">
              <h2>Fotos del equipo</h2>
              <p className="suave pequeno" style={{ marginTop: 0 }}>Depuradora, filtro, bomba, clorador, cuadro eléctrico… Los técnicos las ven al hacer el parte.</p>
              {fotos.length > 0 && (
                <div className="miniaturas grandes">
                  {fotos.map((f) => (
                    <figure key={f.id} className="foto-equipo">
                      <a href={`/fotos/equipo/${f.id}`} target="_blank" rel="noopener" className="miniatura">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/fotos/equipo/${f.id}`} alt={f.descripcion ?? "Equipo de la piscina"} loading="lazy" />
                      </a>
                      <figcaption className="suave pequeno">
                        {f.descripcion}
                        <form action={borrarFotoEquipo} className="en-linea">
                          <input type="hidden" name="id" value={f.id} />
                          <button className="enlace pequeno" type="submit">Borrar</button>
                        </form>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              )}
              <SubirFotosEquipo piscinaId={x.id} />
            </section>
            <section className="tarjeta">
              <h2>Libro de registro</h2>
              <p className="suave pequeno" style={{ marginTop: 0 }}>
                {llevaLibroRegistro(x.tipo)
                  ? "Obligatorio en esta piscina (RD 742/2013, art. 4.3): debe estar a disposición de Sanidad y de los usuarios."
                  : "En una piscina privada no es obligatorio, pero puedes dárselo al propietario."}
              </p>
              <form action={`/piscinas/${x.id}/libro`} method="get" target="_blank" className="filtros" style={{ marginBottom: 0 }}>
                <label className="pequeno">Desde<input type="date" name="desde" defaultValue={`${new Date().getFullYear()}-01-01`} /></label>
                <label className="pequeno">Hasta<input type="date" name="hasta" defaultValue={aInputMadrid(new Date(), true)} /></label>
                <button className="secundario" type="submit">Descargar PDF</button>
              </form>
            </section>
            <section className="tarjeta" id="incidencias">
              <h2>Incidencias para Sanidad</h2>
              <p className="suave pequeno" style={{ marginTop: 0 }}>
                Ahogamientos, lesiones medulares o en la cabeza, quemaduras graves, electrocución o intoxicación por productos (RD 742/2013, art. 13).
                El titular las notifica a Sanidad de la comunidad autónoma con los datos del anexo V. Piscina de tipo {tipoRD(x.tipo)}.
              </p>
              {incidencias.length > 0 && (
                <ul className="lista-simple">
                  {incidencias.map((i) => (
                    <li key={i.id} style={{ marginBottom: 10 }}>
                      <strong>{i.tipo === "OTRA" ? i.otraDescripcion || "Otra" : TIPOS_INCIDENCIA[i.tipo]}</strong>{" "}
                      <span className="suave pequeno">{verFecha(i.fecha)} · {i.afectados} {i.afectados === 1 ? "afectado" : "afectados"} · {ACCIONES_INCIDENCIA[i.accion]}</span>{" "}
                      {i.notificadaEn
                        ? <span className="etiqueta ok">Notificada el {verFecha(i.notificadaEn, false)}{i.notificadaA ? ` a ${i.notificadaA}` : ""}</span>
                        : <span className="etiqueta error">Sin notificar</span>}
                      <div className="acciones" style={{ marginTop: 6 }}>
                        <a className="boton secundario pequeno" href={`/incidencias/${i.id}`} target="_blank" rel="noopener">Notificación (PDF)</a>
                        {!i.notificadaEn && (
                          <>
                            <details>
                              <summary className="pequeno">Marcar como notificada</summary>
                              <form action={marcarNotificada} className="filtros" style={{ marginBottom: 0 }}>
                                <input type="hidden" name="id" value={i.id} />
                                <label className="pequeno">Fecha<input type="date" name="notificadaEn" defaultValue={aInputMadrid(new Date(), true)} required /></label>
                                <label className="pequeno">A quién<input name="notificadaA" maxLength={200} placeholder="Ej.: Salut Pública Girona" /></label>
                                <button className="secundario" type="submit">Guardar</button>
                              </form>
                            </details>
                            <form action={borrarIncidencia} className="en-linea">
                              <input type="hidden" name="id" value={i.id} />
                              <button className="enlace pequeno" type="submit">Borrar</button>
                            </form>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <details>
                <summary>Registrar una incidencia</summary>
                <form action={crearIncidencia} className="rejilla" style={{ gridTemplateColumns: "1fr 1fr" }}>
                  <input type="hidden" name="piscinaId" value={x.id} />
                  <label>Tipo
                    <select name="tipo" required defaultValue="AHOGAMIENTO">
                      {Object.entries(TIPOS_INCIDENCIA).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                    </select>
                  </label>
                  <label>Si es «Otra», cuál<input name="otraDescripcion" maxLength={200} placeholder="Ej.: caída en la escalera" /></label>
                  <label>Fecha y hora<input type="datetime-local" name="fecha" required defaultValue={aInputMadrid(new Date())} /></label>
                  <label>Afectados<input type="number" name="afectados" min={1} max={999} defaultValue={1} required /></label>
                  <label>Sexo
                    <select name="sexo" defaultValue="">
                      <option value="">Sin indicar</option>
                      {Object.entries(SEXOS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                    </select>
                  </label>
                  <label>Edad (años)<input name="edad" maxLength={40} placeholder="Ej.: 8, o «8 y 35»" /></label>
                  <label>Acciones
                    <select name="accion" defaultValue="SIN_CIERRE">
                      {Object.entries(ACCIONES_INCIDENCIA).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                    </select>
                  </label>
                  <span />
                  <label style={{ gridColumn: "1 / -1" }}>Qué ha pasado (sin nombres)<textarea name="descripcion" rows={3} maxLength={2000} /></label>
                  <label style={{ gridColumn: "1 / -1" }}>Medidas correctoras y preventivas<textarea name="medidas" rows={3} maxLength={2000} /></label>
                  <div><button type="submit">Registrar incidencia</button></div>
                </form>
              </details>
            </section>
            <section className="tarjeta">
              <div className="tarjeta-cabecera">
                <h2>Últimas visitas</h2>
                {x.activa && <Link className="pequeno" href={`/tecnico/visita/${x.id}`}>Hacer parte</Link>}
              </div>
              {visitas.length ? (
                <ul className="lista-simple">
                  {visitas.map((v) => (
                    <li key={v.id}>
                      <Link href={`/visitas/${v.id}`}>{verFecha(v.fecha)}</Link>{" "}
                      <span className="suave pequeno">{v.tecnico?.nombre}</span>{" "}
                      {v.anuladaEn ? <span className="etiqueta">Anulada</span> : v.cierre ? <span className="etiqueta error">Cierre</span> : v.fueraDeRango ? <span className="etiqueta aviso">Fuera de rango</span> : <span className="etiqueta ok">Correcta</span>}
                    </li>
                  ))}
                </ul>
              ) : <p className="suave">Aún no hay partes de esta piscina.</p>}
              {visitas.length > 0 && <Link className="pequeno" href={`/visitas?q=${encodeURIComponent(x.nombre)}&desde=2000-01-01`}>Ver todas</Link>}
            </section>
          </div>
          <div>
            {situada ? (
              <MapaRuta puntos={[{ id: x.id, nombre: x.nombre, lat: x.latitud!, lng: x.longitud!, color: "#0e7490", etiqueta: "" }]} bajo />
            ) : (
              <p className="mensaje aviso">Esta piscina no está en el mapa. <Link href={`/piscinas/${x.id}?editar=1`}>Pega sus coordenadas</Link> para ordenarla bien en la ruta.</p>
            )}
            <form action={bajaPiscina} className="acciones">
              <input type="hidden" name="id" value={x.id} />
              <input type="hidden" name="activa" value={x.activa ? "0" : "1"} />
              <button className={x.activa ? "peligro pequeno" : "secundario pequeno"} type="submit">{x.activa ? "Dar de baja la piscina" : "Reactivar"}</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

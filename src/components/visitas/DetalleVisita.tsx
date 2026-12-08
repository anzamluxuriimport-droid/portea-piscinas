import { evaluar, estadoMedida, medidasPara, PARAMETROS, rangoTexto, verMedida, type Medida } from "@/lib/visitas/calidad-agua";
import { TAREAS, esTarea } from "@/lib/visitas/tareas";
import { verFecha } from "@/lib/formularios";
import type { VisitaCompleta } from "@/lib/visitas/consultas";

const ESTADO = { ok: "Correcto", fuera: "Fuera de rango", cierre: "Cierre del vaso" } as const;

/** Parte de visita para leerlo: agua, avisos, tareas, productos, fotos y firma. `urlFoto` da la dirección de cada foto. */
export function DetalleVisita({ v, urlFoto, urlFirma }: { v: VisitaCompleta; urlFoto: (id: string) => string; urlFirma: string | null }) {
  const interior = v.piscina.ubicacion === "INTERIOR";
  const pedidas = new Set<Medida>(medidasPara(v.piscina.tratamiento, interior));
  const claves = (Object.keys(PARAMETROS) as Medida[]).filter((c) => pedidas.has(c) || v[c] != null);
  const avisos = evaluar({ ...v, interior, climatizada: v.piscina.climatizada });
  const antes = v.fotos.filter((f) => f.momento === "ANTES");
  const despues = v.fotos.filter((f) => f.momento === "DESPUES");
  return (
    <>
      {v.anuladaEn && (
        <p className="mensaje error" role="note">Parte anulado el {verFecha(v.anuladaEn)}. Motivo: {v.anuladaMotivo}</p>
      )}
      <section className="tarjeta">
        <h2>Agua</h2>
        <div className="tabla">
          <table>
            <thead><tr><th>Parámetro</th><th>Valor</th><th>Correcto</th><th>Estado</th></tr></thead>
            <tbody>
              {claves.map((c) => {
                const val = v[c];
                const e = estadoMedida(c, val, { climatizada: v.piscina.climatizada || interior, temperaturaAgua: v.temperatura });
                return (
                  <tr key={c}>
                    <td>{PARAMETROS[c].nombre}</td>
                    <td><strong>{val != null ? verMedida(c, val) : "—"}</strong></td>
                    <td className="suave">{rangoTexto(c)}</td>
                    <td>{e ? <span className={`etiqueta ${e === "ok" ? "ok" : e === "fuera" ? "aviso" : "error"}`}>{ESTADO[e]}</span> : <span className="suave">No medido</span>}</td>
                  </tr>
                );
              })}
              <tr>
                <td>Transparencia (desagüe de fondo visible)</td>
                <td><strong>{v.transparente == null ? "—" : v.transparente ? "Sí" : "No"}</strong></td>
                <td className="suave">Bien visible</td>
                <td>{v.transparente == null ? <span className="suave">No anotado</span> : <span className={`etiqueta ${v.transparente ? "ok" : "error"}`}>{v.transparente ? "Correcto" : "Cierre del vaso"}</span>}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {(avisos.length > 0 || v.medidasCorrectoras) && (
        <section className={`tarjeta avisos-agua${v.cierre ? " cierre" : ""}`}>
          <h2>{v.cierre ? "Situación de cierre del vaso" : "Valores fuera de rango"}</h2>
          {avisos.length > 0 && <ul>{avisos.map((a) => <li key={a.clave}>{a.texto}</li>)}</ul>}
          {v.medidasCorrectoras && (<><strong>Medidas correctoras</strong><p style={{ whiteSpace: "pre-line", marginTop: 4 }}>{v.medidasCorrectoras}</p></>)}
        </section>
      )}

      <div className="dos-columnas">
        <section className="tarjeta">
          <h2>Tareas</h2>
          {v.tareas.length ? (
            <ul className="lista-ok">{v.tareas.filter(esTarea).map((t) => <li key={t}>{TAREAS[t]}</li>)}</ul>
          ) : <p className="suave">Sin tareas anotadas.</p>}
          {v.observaciones && (<><h3>Observaciones</h3><p style={{ whiteSpace: "pre-line" }}>{v.observaciones}</p></>)}
        </section>
        <section className="tarjeta">
          <h2>Productos</h2>
          {v.productos.length ? (
            <ul className="lista-simple">
              {v.productos.map((p) => (
                <li key={p.id}>{p.producto.nombre}: <strong>{Number(p.cantidad).toLocaleString("es-ES")} {p.producto.unidad}</strong></li>
              ))}
            </ul>
          ) : <p className="suave">No se han usado productos.</p>}
        </section>
      </div>

      {v.fotos.length > 0 && (
        <section className="tarjeta">
          <h2>Fotos</h2>
          {([["Antes", antes], ["Después", despues]] as const).map(([t, l]) => l.length > 0 && (
            <div key={t} className="fotos">
              <strong>{t}</strong>
              <div className="miniaturas grandes">
                {l.map((f, i) => (
                  <a key={f.id} href={urlFoto(f.id)} target="_blank" rel="noopener" className="miniatura">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={urlFoto(f.id)} alt={`${t} ${i + 1}`} loading="lazy" />
                  </a>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {urlFirma && (
        <section className="tarjeta">
          <h2>Firma</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlFirma} alt="Firma del cliente" style={{ maxWidth: 320, width: "100%", border: "1px solid var(--borde)", borderRadius: 8 }} />
          {v.firmaNombre && <p className="suave pequeno">{v.firmaNombre}</p>}
        </section>
      )}
    </>
  );
}

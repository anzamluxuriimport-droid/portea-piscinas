import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { aInputMadrid, fechaMadrid, verFecha } from "@/lib/formularios";
import { calcularTotales, centDe, euros, TIPOS_IVA } from "@/lib/facturacion/importes";
import { problemasParaEmitir } from "@/lib/facturacion/facturas";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { anular, borrar, borrarLinea, emitir, guardarDatos, marcarCobro, nuevaLinea, rectificar } from "../acciones";

export const metadata: Metadata = { title: "Factura" };

const TIPO = { F1: "Factura", F2: "Factura simplificada", R4: "Factura rectificativa" } as const;
const ENVIO = { PENDIENTE: "Pendiente de enviar a Hacienda", CORRECTO: "Aceptado por Hacienda", ACEPTADO_CON_ERRORES: "Aceptado con errores", INCORRECTO: "Rechazado por Hacienda" } as const;

export default async function Factura({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<ParamsMensaje> }) {
  const s = await requerir(...OFICINA);
  const [{ id }, p] = await Promise.all([params, searchParams]);
  const f = await db.factura.findUnique({
    where: { id },
    include: {
      cliente: { include: { piscinas: { take: 1, orderBy: { createdAt: "asc" } } } },
      lineas: { orderBy: { orden: "asc" }, include: { _count: { select: { productos: true } } } },
      rectificada: { select: { id: true, numSerie: true } },
      rectificativas: { select: { id: true, numSerie: true, estado: true } },
      registros: { orderBy: { secuencia: "asc" } },
    },
  });
  if (!f) notFound();
  const borrador = f.estado === "BORRADOR";
  const t = calcularTotales(f.lineas.map((l) => ({ importe: centDe(l.importe), ivaPct: Number(l.ivaPct) })));
  const empresa = borrador ? await db.empresa.findFirst() : null;
  const c = f.cliente;
  const direccion = c.direccion ?? c.piscinas[0]?.direccion ?? null;
  const previo = borrador ? problemasParaEmitir({ tipo: f.tipo, lineas: f.lineas, total: t.total }, { nif: c.nif, direccion }, empresa) : null;
  const tipo = previo?.tipo ?? f.tipo;
  return (
    <>
      <div className="cabecera">
        <div>
          <div className="migas"><Link href="/facturas">Facturas</Link> /</div>
          <h1>{f.numSerie ? `${TIPO[f.tipo]} ${f.numSerie}` : `Borrador de ${TIPO[tipo].toLowerCase()}`}</h1>
          <p className="suave">
            <Link href={`/clientes/${c.id}`}>{f.clienteNombre ?? c.nombre}</Link>
            {f.fechaExpedicion && ` · ${verFecha(f.fechaExpedicion, false)}`}
            {f.rectificada && <> · rectifica <Link href={`/facturas/${f.rectificada.id}`}>{f.rectificada.numSerie}</Link></>}
          </p>
        </div>
        <div className="acciones" style={{ marginTop: 0 }}>
          <a className="boton secundario" href={`/facturas/${f.id}/pdf`} target="_blank" rel="noopener">{borrador ? "Vista previa PDF" : "PDF"}</a>
        </div>
      </div>
      <Mensaje {...p} />
      {f.estado === "ANULADA" && <p className="mensaje error">Anulada: {f.motivoAnulacion}</p>}

      <section className="tarjeta">
        <div className="tabla" style={{ margin: 0 }}>
          <table>
            <thead><tr><th>Concepto</th><th className="num">Cantidad</th><th className="num">Precio</th><th className="num ocultar-movil">IVA</th><th className="num">Importe</th>{borrador && <th></th>}</tr></thead>
            <tbody>
              {f.lineas.map((l) => (
                <tr key={l.id}>
                  <td>{l.concepto}{l._count.productos > 0 && <div className="suave pequeno">{l._count.productos} anotaciones de partes de visita</div>}</td>
                  <td className="num">{Number(l.cantidad).toLocaleString("es-ES", { maximumFractionDigits: 3 })}</td>
                  <td className="num">{euros(centDe(l.precio))}</td>
                  <td className="num ocultar-movil">{Number(l.ivaPct)} %</td>
                  <td className="num">{euros(centDe(l.importe))}</td>
                  {borrador && (
                    <td className="num">
                      <form action={borrarLinea}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="lineaId" value={l.id} /><button className="secundario pequeno" type="submit" aria-label="Quitar línea">Quitar</button></form>
                    </td>
                  )}
                </tr>
              ))}
              {!f.lineas.length && <tr><td colSpan={6} className="vacio">Sin líneas.</td></tr>}
            </tbody>
          </table>
        </div>
        <dl className="ficha" style={{ maxWidth: 360, marginLeft: "auto" }}>
          {t.tramos.map((x) => (<Fragment key={x.tipo}><dt>Base al {x.tipo} %</dt><dd className="num">{euros(x.base)}</dd><dt>IVA {x.tipo} %</dt><dd className="num">{euros(x.cuota)}</dd></Fragment>))}
          <dt><strong>Total</strong></dt><dd className="num"><strong>{euros(t.total)}</strong></dd>
        </dl>

        {borrador && (
          <form action={nuevaLinea} className="rejilla" style={{ marginTop: 12 }}>
            <input type="hidden" name="id" value={f.id} />
            <label className="ancho">Concepto<input name="concepto" required maxLength={500} placeholder="Cambio de arena del filtro" /></label>
            <label>Cantidad<input name="cantidad" inputMode="decimal" defaultValue="1" /></label>
            <label>Precio (sin IVA)<input name="precio" inputMode="decimal" required placeholder="0,00" /></label>
            <label>IVA<select name="ivaPct" defaultValue="21">{TIPOS_IVA.map((i) => <option key={i} value={i}>{i} %</option>)}</select></label>
            <div style={{ alignSelf: "end" }}><button className="secundario" type="submit">Añadir línea</button></div>
          </form>
        )}
      </section>

      {borrador ? (
        <>
          <form action={guardarDatos} className="tarjeta">
            <h2>Datos de la factura</h2>
            <input type="hidden" name="id" value={f.id} />
            <div className="rejilla">
              <label className="ancho">Descripción<input name="descripcion" defaultValue={f.descripcion} maxLength={500} /></label>
              <label>Forma de pago<input name="formaPago" defaultValue={f.formaPago ?? ""} placeholder="Domiciliación bancaria" /></label>
              <label>Vencimiento<input type="date" name="vencimiento" defaultValue={aInputMadrid(f.vencimiento, true)} /></label>
              <label className="ancho">Observaciones<textarea name="observaciones" rows={2} defaultValue={f.observaciones ?? ""} /></label>
            </div>
            <div className="acciones"><button className="secundario" type="submit">Guardar</button></div>
          </form>
          <section className="tarjeta">
            <h2>Emitir</h2>
            {previo!.problemas.length ? (
              <ul className="mensaje error" style={{ paddingLeft: 28 }}>{previo!.problemas.map((x) => <li key={x}>{x}</li>)}</ul>
            ) : (
              <p className="suave">
                Se emitirá como <strong>{TIPO[tipo].toLowerCase()}</strong>{tipo === "F2" && " (el cliente no tiene NIF y no pasa de 400 €)"} con la fecha de hoy y el siguiente número de su serie.
                Una vez emitida no se puede cambiar ni borrar: solo anular (si fue un error) o rectificar.
              </p>
            )}
            <div className="acciones">
              <form action={emitir}><input type="hidden" name="id" value={f.id} /><button type="submit" disabled={previo!.problemas.length > 0}>Emitir factura</button></form>
              <form action={borrar}><input type="hidden" name="id" value={f.id} /><button className="peligro" type="submit">Borrar borrador</button></form>
            </div>
          </section>
        </>
      ) : (
        <div className="dos-columnas">
          <section className="tarjeta">
            <h2>Cobro</h2>
            {f.estado === "EMITIDA" && f.tipo !== "R4" ? (
              <form action={marcarCobro} className="acciones" style={{ marginTop: 0 }}>
                <input type="hidden" name="id" value={f.id} />
                <input type="hidden" name="cobrada" value={f.cobradaEn ? "0" : "1"} />
                {!f.cobradaEn && f.vencimiento && f.vencimiento < fechaMadrid(aInputMadrid(new Date(), true))! ? (
                  <span className="etiqueta error" role="alert">Vencida el {verFecha(f.vencimiento, false)}: sin cobrar</span>
                ) : (
                  <span className="suave">{f.cobradaEn ? `Cobrada el ${verFecha(f.cobradaEn, false)}.` : `Pendiente de cobro${f.vencimiento ? `, vence el ${verFecha(f.vencimiento, false)}` : ""}.`}</span>
                )}
                <button className={f.cobradaEn ? "secundario pequeno" : "pequeno"} type="submit">{f.cobradaEn ? "Desmarcar" : "Marcar como cobrada"}</button>
              </form>
            ) : <p className="suave">—</p>}
            <h3>Registro de facturación (Verifactu)</h3>
            <ul className="lista-simple pequeno">
              {f.registros.map((r) => (
                <li key={r.id}>{r.tipo === "ALTA" ? "Alta" : "Anulación"} nº {r.secuencia} · {ENVIO[r.estadoEnvio]}<div className="suave" style={{ wordBreak: "break-all" }}>Huella {r.huella.slice(0, 16)}…</div></li>
              ))}
            </ul>
          </section>
          {s.rol === "ADMIN" && f.estado === "EMITIDA" && (
            <section className="tarjeta">
              <h2>Corregir</h2>
              {f.rectificativas.length > 0 && <p className="pequeno">Rectificativas: {f.rectificativas.map((r) => <Link key={r.id} href={`/facturas/${r.id}`} style={{ marginRight: 8 }}>{r.numSerie ?? "borrador"}</Link>)}</p>}
              {f.tipo === "F1" && (
                <details>
                  <summary>Hacer una rectificativa</summary>
                  <p className="suave pequeno">Para cambiar un importe o anular parte de la factura. Se crea un borrador con las líneas en negativo que puedes ajustar.</p>
                  <form action={rectificar} className="rejilla" style={{ gridTemplateColumns: "1fr" }}>
                    <input type="hidden" name="id" value={f.id} />
                    <label>Motivo<input name="motivo" required maxLength={500} placeholder="Precio de la cuota mal aplicado" /></label>
                    <div><button className="secundario" type="submit">Crear rectificativa</button></div>
                  </form>
                </details>
              )}
              <details style={{ marginTop: 12 }}>
                <summary>Anular (emitida por error)</summary>
                <p className="suave pequeno">Solo si la factura no debió emitirse (cliente equivocado, duplicada…). Queda registrada la anulación y el número no se reutiliza. No se puede deshacer.</p>
                <form action={anular} className="rejilla" style={{ gridTemplateColumns: "1fr" }}>
                  <input type="hidden" name="id" value={f.id} />
                  <label>Motivo<input name="motivo" required maxLength={500} /></label>
                  <div><button className="peligro" type="submit">Anular factura</button></div>
                </form>
              </details>
            </section>
          )}
        </div>
      )}
    </>
  );
}

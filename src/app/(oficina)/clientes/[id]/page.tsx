import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { CANALES_AVISO, llevaLibroRegistro, telefonoWhatsApp, TIPOS_CLIENTE, TIPOS_PISCINA_CORTO, verEuros, verVolumen } from "@/lib/piscinas";
import { DIAS_CORTO } from "@/lib/rutas";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { Icono } from "@/components/Iconos";
import { CamposCliente } from "../FormCliente";
import { bajaCliente, guardarCliente } from "../acciones";

export const metadata: Metadata = { title: "Cliente" };

export default async function FichaCliente({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<ParamsMensaje & { editar?: string }> }) {
  await requerir(...OFICINA);
  const [{ id }, p] = await Promise.all([params, searchParams]);
  const c = await db.cliente.findUnique({
    where: { id },
    include: { piscinas: { orderBy: [{ activa: "desc" }, { nombre: "asc" }], include: { paradas: { select: { diaSemana: true } } } } },
  });
  if (!c) notFound();
  const wa = telefonoWhatsApp(c.telefono);
  return (
    <>
      <div className="cabecera">
        <div>
          <div className="migas"><Link href="/clientes">Clientes</Link> /</div>
          <h1>{c.nombre} {!c.activo && <span className="etiqueta error">De baja</span>}</h1>
          <p className="suave">{TIPOS_CLIENTE[c.tipo]}{c.contacto ? ` · ${c.contacto}` : ""}</p>
        </div>
        <div className="acciones" style={{ marginTop: 0 }}>
          {wa && <a className="boton secundario" href={`https://wa.me/${wa}`} target="_blank" rel="noopener">WhatsApp</a>}
          {c.telefono && <a className="boton secundario" href={`tel:${c.telefono.replace(/\s/g, "")}`}><Icono.telefono /> Llamar</a>}
          {!p.editar && <Link className="boton secundario" href={`/clientes/${c.id}?editar=1`}>Editar</Link>}
        </div>
      </div>
      <Mensaje {...p} />

      {p.editar ? (
        <form action={guardarCliente} className="tarjeta">
          <input type="hidden" name="id" value={c.id} />
          <CamposCliente c={c} />
          <div className="acciones">
            <button type="submit">Guardar</button>
            <Link className="boton secundario" href={`/clientes/${c.id}`}>Cancelar</Link>
          </div>
        </form>
      ) : (
        <div className="columna-lateral">
          <section className="tarjeta">
            <div className="tarjeta-cabecera">
              <h2>Piscinas</h2>
              {c.activo && <Link className="boton pequeno" href={`/piscinas/nueva?cliente=${c.id}`}><Icono.mas /> Añadir piscina</Link>}
            </div>
            {c.piscinas.length ? (
              <ul className="paradas">
                {c.piscinas.map((x) => (
                  <li key={x.id} className="parada">
                    <span className="numero" style={{ background: x.activa ? "var(--agua)" : "var(--borde-fuerte)" }}><Icono.piscina /></span>
                    <div className="datos">
                      <Link href={`/piscinas/${x.id}`}><strong>{x.nombre}</strong></Link>
                      <span>{x.direccion}, {x.municipio} · {[verVolumen(x.volumenM3), verEuros(x.precioMensual) && `${verEuros(x.precioMensual)}/mes`].filter(Boolean).join(" · ")}</span>
                    </div>
                    <div className="botones" style={{ gap: 6 }}>
                      <span className="etiqueta">{TIPOS_PISCINA_CORTO[x.tipo]}</span>
                      {llevaLibroRegistro(x.tipo) && <span className="etiqueta agua" title="Lleva libro de registro de Sanidad (RD 742/2013)">Libro</span>}
                      {!x.activa ? <span className="etiqueta error">De baja</span> : x.paradas.length ? (
                        <span className="etiqueta ok">{x.paradas.map((d) => DIAS_CORTO[d.diaSemana - 1]).join(" ")}</span>
                      ) : <span className="etiqueta aviso">Sin ruta</span>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="vacio"><strong>Sin piscinas</strong>Añade la piscina de este cliente para ponerla en una ruta.</p>
            )}
          </section>
          <aside className="tarjeta">
            <h2>Datos</h2>
            <dl className="ficha">
              <dt>Teléfono</dt><dd>{c.telefono || "—"}</dd>
              <dt>Email</dt><dd>{c.email || "—"}</dd>
              <dt>Avisos</dt><dd>{CANALES_AVISO[c.avisoPor]}</dd>
              <dt>NIF</dt><dd>{c.nif || "—"}</dd>
              <dt>Facturar a</dt><dd>{c.direccion ? `${c.direccion}, ${c.codigoPostal ?? ""} ${c.municipio ?? ""}` : "Dirección de la piscina"}</dd>
              {c.notas && (<><dt>Notas</dt><dd style={{ whiteSpace: "pre-line" }}>{c.notas}</dd></>)}
            </dl>
            <form action={bajaCliente} className="acciones">
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="activo" value={c.activo ? "0" : "1"} />
              <button className={c.activo ? "peligro pequeno" : "secundario pequeno"} type="submit">{c.activo ? "Dar de baja" : "Reactivar"}</button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}

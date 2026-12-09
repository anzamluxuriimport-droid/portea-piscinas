import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OFICINA, requerir } from "@/lib/auth";
import { verFecha } from "@/lib/formularios";
import { visitaCompleta } from "@/lib/visitas/consultas";
import { DetalleVisita } from "@/components/visitas/DetalleVisita";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { anularVisita } from "../acciones";
import { AvisarPropietario } from "@/components/visitas/AvisarPropietario";
import { enlacesAviso } from "@/lib/visitas/avisos-ui";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Parte de visita" };

export default async function Visita({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<ParamsMensaje> }) {
  await requerir(...OFICINA);
  const [{ id }, p] = await Promise.all([params, searchParams]);
  const v = await visitaCompleta(id);
  if (!v) notFound();
  const empresa = await db.empresa.findFirst({ select: { razonSocial: true } });
  const aviso = enlacesAviso(v, empresa?.razonSocial ?? "");
  return (
    <>
      <div className="cabecera">
        <div>
          <div className="migas"><Link href="/visitas">Visitas</Link> / <Link href={`/piscinas/${v.piscina.id}`}>{v.piscina.nombre}</Link> /</div>
          <h1>Parte del {verFecha(v.fecha)}</h1>
          <p className="suave">{v.piscina.cliente.nombre} · {v.tecnico?.nombre ?? v.creadoPor.nombre}</p>
        </div>
      </div>
      <Mensaje {...p} />
      {!v.anuladaEn && (
        <section className="tarjeta">
          <div className="tarjeta-cabecera">
            <h2>Propietario</h2>
            <a className="pequeno" href={`/v/${v.token}`} target="_blank" rel="noopener">Ver como el propietario</a>
          </div>
          <AvisarPropietario id={v.id} {...aviso} />
        </section>
      )}
      {v.cierre && !v.anuladaEn && (
        <section className="tarjeta avisos-agua cierre">
          <h2>Cierre del vaso: qué hay que hacer</h2>
          <p className="pequeno" style={{ marginTop: 0 }}>
            Este control da situación de cierre (RD 742/2013, anexo I). El vaso queda cerrado al baño hasta que otro control dé valores correctos,
            hay que avisar a los usuarios y, si lo pide la normativa de la comunidad autónoma, comunicarlo a Sanidad (art. 12).
          </p>
          <div className="acciones" style={{ marginTop: 0 }}>
            <a className="boton" href={`/visitas/${v.id}/cierre`} target="_blank" rel="noopener">Comunicado de cierre y aviso a usuarios (PDF)</a>
            <a className="boton secundario" href={`/tecnico/visita/${v.piscina.id}`}>Nuevo control para reabrir</a>
          </div>
          {!v.medidasCorrectoras && <p className="suave pequeno">No se anotaron medidas correctoras: el PDF deja el hueco para escribirlas a mano.</p>}
        </section>
      )}
      <DetalleVisita v={v} urlFoto={(f) => `/fotos/${f}`} urlFirma={v.firmaRuta ? `/fotos/firma/${v.id}` : null} />
      {!v.anuladaEn && (
        <details className="tarjeta">
          <summary>Anular este parte</summary>
          <p className="suave pequeno">Los partes no se borran ni se modifican: son el registro de autocontrol. Si tiene un error, anúlalo con el motivo y haz uno nuevo. La anulación no se puede deshacer.</p>
          <form action={anularVisita} className="rejilla" style={{ gridTemplateColumns: "1fr" }}>
            <input type="hidden" name="id" value={v.id} />
            <label>Motivo<input name="motivo" required minLength={5} maxLength={500} placeholder="Ej.: medida de pH mal anotada" /></label>
            <div><button type="submit" className="peligro">Anular parte</button></div>
          </form>
        </details>
      )}
    </>
  );
}

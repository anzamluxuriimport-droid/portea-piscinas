import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OFICINA, requerir } from "@/lib/auth";
import { verFecha } from "@/lib/formularios";
import { visitaCompleta } from "@/lib/visitas/consultas";
import { DetalleVisita } from "@/components/visitas/DetalleVisita";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { anularVisita } from "../acciones";

export const metadata: Metadata = { title: "Parte de visita" };

export default async function Visita({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<ParamsMensaje> }) {
  await requerir(...OFICINA);
  const [{ id }, p] = await Promise.all([params, searchParams]);
  const v = await visitaCompleta(id);
  if (!v) notFound();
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

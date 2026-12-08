import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requerir } from "@/lib/auth";
import { verFecha } from "@/lib/formularios";
import { visitaCompleta } from "@/lib/visitas/consultas";
import { DetalleVisita } from "@/components/visitas/DetalleVisita";
import { CabeceraTecnico } from "../../CabeceraTecnico";

export const metadata: Metadata = { title: "Parte de visita" };

export default async function ParteGuardado({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> }) {
  const s = await requerir();
  const [{ id }, p] = await Promise.all([params, searchParams]);
  const v = await visitaCompleta(id);
  if (!v || (s.rol === "TECNICO" && v.creadoPorId !== s.id)) notFound();
  return (
    <>
      <CabeceraTecnico oficina={s.rol !== "TECNICO"} />
      <main className="contenedor" style={{ maxWidth: 720 }}>
        <div className="migas"><Link href="/tecnico">Mi ruta</Link> /</div>
        {p.ok && <p className="mensaje ok" role="status">Parte guardado. Ya no se puede modificar; si hay un error, la oficina puede anularlo.</p>}
        <h1 style={{ marginBottom: 4 }}>{v.piscina.nombre}</h1>
        <p className="suave" style={{ marginTop: 0 }}>{verFecha(v.fecha)} · {v.tecnico?.nombre ?? v.creadoPor.nombre}</p>
        <DetalleVisita v={v} urlFoto={(f) => `/fotos/${f}`} urlFirma={v.firmaRuta ? `/fotos/firma/${v.id}` : null} />
        <Link className="boton" href="/tecnico" style={{ width: "100%", marginTop: 8 }}>Volver a mi ruta</Link>
      </main>
    </>
  );
}

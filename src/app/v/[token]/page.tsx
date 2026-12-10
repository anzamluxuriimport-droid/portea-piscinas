import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { verFecha } from "@/lib/formularios";
import { visitaPorToken } from "@/lib/visitas/consultas";
import { DetalleVisita } from "@/components/visitas/DetalleVisita";

export const metadata: Metadata = { title: "Parte de mantenimiento", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Parte de visita para el propietario: se abre con el enlace que le manda la empresa, sin cuenta. */
export default async function PartePublico({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const v = await visitaPorToken(token);
  if (!v) notFound();
  const e = v.empresa;
  return (
    <main className="contenedor" style={{ maxWidth: 760, paddingTop: 24 }}>
      <p className="suave pequeno" style={{ margin: 0 }}>{e.razonSocial}</p>
      <h1 style={{ margin: "4px 0" }}>Mantenimiento de la piscina «{v.piscina.nombre}»</h1>
      <p className="suave" style={{ marginTop: 0 }}>{verFecha(v.fecha)} · {v.tecnico?.nombre ?? v.creadoPor.nombre}</p>
      {v.anuladaEn ? (
        <p className="mensaje aviso">La empresa ha anulado este parte. Si tiene dudas, contacte con ella.</p>
      ) : (
        <DetalleVisita v={v} urlFoto={(f) => `/v/${token}/foto/${f}`} urlFirma={null} />
      )}
      <section className="tarjeta pequeno suave">
        <p style={{ marginTop: 0 }}>
          Valores de referencia del Real Decreto 742/2013 (criterios técnico-sanitarios de las piscinas). En una piscina privada son orientativos.
        </p>
        <p style={{ marginBottom: 0 }}>
          ¿Dudas? {[e.telefono && <a key="t" href={`tel:${e.telefono.replace(/\s/g, "")}`}>{e.telefono}</a>, e.email && <a key="m" href={`mailto:${e.email}`}>{e.email}</a>].filter(Boolean).reduce<React.ReactNode[]>((a, x, i) => (i ? [...a, " · ", x] : [x]), [])}
          {!e.telefono && !e.email && `Contacte con ${e.razonSocial}.`}
          {" "}Responsable del tratamiento de los datos: {e.razonSocial}. Servicio prestado con Portea Piscinas (PORTEA LABS SL).
        </p>
      </section>
    </main>
  );
}

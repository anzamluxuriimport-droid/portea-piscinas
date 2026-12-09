import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requerir } from "@/lib/auth";
import { llevaLibroRegistro, TRATAMIENTOS, verVolumen } from "@/lib/piscinas";
import { verFecha } from "@/lib/formularios";
import { medidasPara, PARAMETROS, rangoTexto } from "@/lib/visitas/calidad-agua";
import { TAREAS } from "@/lib/visitas/tareas";
import { MAX_FOTOS } from "@/lib/visitas/fotos";
import { PRODUCTOS_HABITUALES } from "@/lib/visitas/productos-habituales";
import { CabeceraTecnico } from "../../CabeceraTecnico";
import { ParteVisita } from "../ParteVisita";

export const metadata: Metadata = { title: "Parte de visita" };

export default async function NuevaVisita({ params }: { params: Promise<{ piscinaId: string }> }) {
  const s = await requerir();
  const { piscinaId } = await params;
  const [x, productos, ultima] = await Promise.all([
    db.piscina.findUnique({ where: { id: piscinaId }, include: { cliente: { select: { nombre: true } }, fotos: { orderBy: { createdAt: "asc" }, select: { id: true, descripcion: true } } } }),
    db.producto.findMany({ where: { activo: true }, orderBy: { nombre: "asc" }, select: { id: true, nombre: true, unidad: true } }),
    db.visita.findFirst({ where: { piscinaId, anuladaEn: null }, orderBy: { fecha: "desc" } }),
  ]);
  if (!x || !x.activa) notFound();
  const grupoDe = new Map(PRODUCTOS_HABITUALES.map((h) => [h.nombre, h.grupo]));
  const interior = x.ubicacion === "INTERIOR";
  const medidas = medidasPara(x.tratamiento, interior).map((c) => ({
    clave: c,
    nombre: PARAMETROS[c].nombre,
    unidad: PARAMETROS[c].unidad,
    rango: rangoTexto(c),
    ayuda: PARAMETROS[c].ayuda ?? null,
    anterior: ultima?.[c] ?? null,
  }));
  return (
    <>
      <CabeceraTecnico oficina={s.rol !== "TECNICO"} />
      <main className="contenedor" style={{ maxWidth: 640 }}>
        <div className="migas"><Link href="/tecnico">Mi ruta</Link> /</div>
        <h1 style={{ marginBottom: 4 }}>{x.nombre}</h1>
        <p className="suave" style={{ marginTop: 0 }}>
          {x.cliente.nombre} · {[verVolumen(x.volumenM3), TRATAMIENTOS[x.tratamiento]].filter(Boolean).join(" · ")}
        </p>
        {llevaLibroRegistro(x.tipo) && (
          <p className="mensaje aviso pequeno">Piscina de uso colectivo: este parte cuenta como registro de autocontrol (RD 742/2013). Mide antes de abrir al público.</p>
        )}
        {(x.equipo || x.fotos.length > 0) && (
          <details className="tarjeta">
            <summary><strong>Equipo de la piscina</strong>{x.fotos.length > 0 && <span className="suave"> · {x.fotos.length} {x.fotos.length === 1 ? "foto" : "fotos"}</span>}</summary>
            {x.equipo && <p style={{ whiteSpace: "pre-line" }}>{x.equipo}</p>}
            {x.fotos.length > 0 && (
              <div className="miniaturas">
                {x.fotos.map((f) => (
                  <a key={f.id} href={`/fotos/equipo/${f.id}`} target="_blank" rel="noopener" className="miniatura" title={f.descripcion ?? undefined}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/fotos/equipo/${f.id}`} alt={f.descripcion ?? "Equipo"} loading="lazy" />
                  </a>
                ))}
              </div>
            )}
          </details>
        )}
        {ultima && <p className="suave pequeno">Última visita: {verFecha(ultima.fecha)}. Los valores de entonces salen en gris.</p>}
        <ParteVisita
          piscinaId={x.id}
          medidas={medidas}
          interior={interior}
          climatizada={x.climatizada}
          tareas={Object.entries(TAREAS).map(([clave, texto]) => ({ clave, texto }))}
          productos={productos.map((p) => ({ ...p, grupo: grupoDe.get(p.nombre) ?? "Otros productos" }))}
          maxFotos={MAX_FOTOS}
        />
      </main>
    </>
  );
}

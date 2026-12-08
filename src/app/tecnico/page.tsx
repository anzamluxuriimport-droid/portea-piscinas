import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requerir } from "@/lib/auth";
import { aInputMadrid, fechaMadrid } from "@/lib/formularios";
import { DIAS, diaSemanaMadrid, enlaceGoogleMapsPunto, enlaceWaze, enlacesGoogleMaps } from "@/lib/rutas";
import { telefonoWhatsApp, TIPOS_PISCINA_CORTO, TRATAMIENTOS, verVolumen } from "@/lib/piscinas";
import { CabeceraTecnico } from "./CabeceraTecnico";
import { Icono } from "@/components/Iconos";

export const metadata: Metadata = { title: "Mi ruta de hoy" };

/**
 * «Mi ruta de hoy» en el móvil del técnico: sus piscinas del día en orden, con el acceso y botones para ir con Google Maps o Waze.
 * Desde cada piscina se abre el parte de visita; las ya visitadas hoy salen marcadas.
 */
export default async function MiRuta({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  const s = await requerir();
  const p = await searchParams;
  const hoy = diaSemanaMadrid();
  const pedido = Number(p.dia);
  const dia = Number.isInteger(pedido) && pedido >= 1 && pedido <= 7 ? pedido : hoy;
  const paradas = s.tecnicoId
    ? await db.paradaRuta.findMany({
        where: { tecnicoId: s.tecnicoId, diaSemana: dia, piscina: { activa: true } },
        orderBy: [{ orden: "asc" }, { createdAt: "asc" }],
        include: { piscina: { include: { cliente: { select: { nombre: true, telefono: true } } } } },
      })
    : [];
  const inicioHoy = fechaMadrid(aInputMadrid(new Date(), true))!;
  const hechas = dia === hoy && paradas.length
    ? await db.visita.findMany({
        where: { piscinaId: { in: paradas.map((x) => x.piscinaId) }, fecha: { gte: inicioHoy }, anuladaEn: null },
        orderBy: { fecha: "desc" },
        select: { id: true, piscinaId: true, fueraDeRango: true, creadoPorId: true },
      })
    : [];
  const hecha = new Map<string, (typeof hechas)[number]>();
  for (const v of hechas) if (!hecha.has(v.piscinaId)) hecha.set(v.piscinaId, v);
  const oficina = s.rol !== "TECNICO";
  const google = enlacesGoogleMaps(paradas.map((x) => ({ ...x.piscina, lat: x.piscina.latitud, lng: x.piscina.longitud })));
  return (
    <>
      <CabeceraTecnico oficina={oficina} />
      <main className="contenedor" style={{ maxWidth: 640 }}>
        <div className="cabecera">
          <div>
            <h1>{dia === hoy ? "Mi ruta de hoy" : `Ruta del ${DIAS[dia - 1].toLowerCase()}`}</h1>
            <p className="suave">{DIAS[dia - 1]} · {paradas.length} {paradas.length === 1 ? "piscina" : "piscinas"}{dia === hoy && paradas.length > 0 && ` · ${hecha.size} hechas`}</p>
          </div>
        </div>
        <nav className="pestanas" aria-label="Día">
          {DIAS.map((d, i) => (
            <Link key={d} href={`/tecnico?dia=${i + 1}`} aria-current={i + 1 === dia ? "page" : undefined}>{d.slice(0, 3)}</Link>
          ))}
        </nav>
        {!s.tecnicoId && <p className="mensaje aviso">Tu usuario no está enlazado a ningún técnico. Pídelo a la administración.</p>}
        {google.length > 0 && (
          <div className="acciones" style={{ marginTop: 0, marginBottom: 16 }}>
            {google.map((g, i) => (
              <a key={g} className="boton" href={g} target="_blank" rel="noopener" style={{ flex: 1 }}>
                <Icono.navegar /> {google.length > 1 ? `Ruta completa (tramo ${i + 1})` : "Ruta completa en Google Maps"}
              </a>
            ))}
          </div>
        )}
        {paradas.map((x, i) => {
          const pz = { ...x.piscina, lat: x.piscina.latitud, lng: x.piscina.longitud };
          const wa = telefonoWhatsApp(x.piscina.cliente.telefono);
          const v = hecha.get(x.piscinaId);
          return (
            <article key={x.id} className={`tarjeta visita${v ? " hecha" : ""}`}>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <span className="parada" style={{ padding: 0, border: 0 }}><span className="numero">{i + 1}</span></span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h2 style={{ margin: 0 }}>{x.piscina.nombre}</h2>
                  <p className="suave pequeno" style={{ margin: "2px 0 6px" }}>{x.piscina.direccion}, {x.piscina.municipio}</p>
                  <p className="pequeno" style={{ margin: 0 }}>
                    <span className="etiqueta">{TIPOS_PISCINA_CORTO[x.piscina.tipo]}</span>{" "}
                    <span className="etiqueta agua">{[verVolumen(x.piscina.volumenM3), TRATAMIENTOS[x.piscina.tratamiento]].filter(Boolean).join(" · ")}</span>
                  </p>
                </div>
              </div>
              {x.piscina.acceso && (
                <p className="mensaje aviso pequeno" style={{ margin: "12px 0 0", display: "flex", gap: 8 }}>
                  <Icono.llave /> <span style={{ whiteSpace: "pre-line" }}>{x.piscina.acceso}</span>
                </p>
              )}
              {dia === hoy && (
                v ? (
                  <Link className="boton secundario parte-hecho" href={v.creadoPorId === s.id || oficina ? `/tecnico/parte/${v.id}` : "#"} style={{ width: "100%", marginTop: 12 }}>
                    <Icono.check /> Parte hecho{v.fueraDeRango ? " · fuera de rango" : ""}
                  </Link>
                ) : (
                  <Link className="boton" href={`/tecnico/visita/${x.piscinaId}`} style={{ width: "100%", marginTop: 12 }}><Icono.parte /> Hacer parte de visita</Link>
                )
              )}
              <div className="botones">
                <a className="boton secundario" href={enlaceGoogleMapsPunto(pz)} target="_blank" rel="noopener">Google Maps</a>
                <a className="boton secundario" href={enlaceWaze(pz)} target="_blank" rel="noopener">Waze</a>
                {x.piscina.cliente.telefono && <a className="boton secundario" href={`tel:${x.piscina.cliente.telefono.replace(/\s/g, "")}`}><Icono.telefono /> Llamar</a>}
                {wa && <a className="boton secundario" href={`https://wa.me/${wa}`} target="_blank" rel="noopener">WhatsApp</a>}
              </div>
            </article>
          );
        })}
        {s.tecnicoId && !paradas.length && <p className="tarjeta vacio"><strong>Sin visitas</strong>No tienes piscinas este día.</p>}
      </main>
    </>
  );
}

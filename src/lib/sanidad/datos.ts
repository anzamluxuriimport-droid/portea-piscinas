import "server-only";
import { db } from "@/lib/db";
import { comunidadDe } from "@/lib/geo/espana";
import { TIPOS_PISCINA } from "@/lib/piscinas";
import type { DatosComunes } from "./pdf";

type Dir = { direccion?: string | null; codigoPostal?: string | null; municipio?: string | null };
const dir = (a: Dir) => [a.direccion, [a.codigoPostal, a.municipio].filter(Boolean).join(" ")].filter(Boolean).join(", ");

type PiscinaConCliente = {
  nombre: string;
  direccion: string;
  codigoPostal: string;
  municipio: string;
  provincia: string;
  tipo: keyof typeof TIPOS_PISCINA;
  ubicacion: "EXTERIOR" | "INTERIOR";
  climatizada: boolean;
  cliente: { nombre: string; nif: string | null; telefono: string | null } & Dir;
};

/** Datos de la empresa, el titular y la piscina comunes a los documentos para Sanidad. Null si falta la empresa. */
export async function datosComunes(p: PiscinaConCliente): Promise<DatosComunes | null> {
  const e = await db.empresa.findFirst();
  if (!e) return null;
  return {
    empresa: { razonSocial: e.razonSocial, nif: e.nif, direccion: dir(e), telefono: e.telefono, email: e.email },
    titular: { nombre: p.cliente.nombre, nif: p.cliente.nif, direccion: dir(p.cliente) || null, telefono: p.cliente.telefono },
    piscina: {
      nombre: p.nombre,
      direccion: dir(p),
      municipio: p.municipio,
      provincia: p.provincia,
      comunidad: comunidadDe(p.provincia, p.codigoPostal),
      tipo: p.tipo,
      tipoTexto: TIPOS_PISCINA[p.tipo],
      ubicacion: p.ubicacion,
      climatizada: p.climatizada,
    },
    generado: new Date(),
  };
}

/** Nombre de archivo sin acentos ni espacios. */
export const nombreArchivo = (prefijo: string, nombre: string) =>
  `${prefijo}-${nombre.normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase()}.pdf`;

export function respuestaPdf(pdf: Uint8Array, nombre: string) {
  return new Response(Buffer.from(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nombre}"`, "Cache-Control": "private, no-store" },
  });
}

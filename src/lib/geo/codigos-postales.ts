import datos from "./codigos-postales.json";
import { COMUNIDADES, PROVINCIAS } from "./espana";

export type Poblacion = { municipio: string; provincia: string; comunidad: string };

/** Origen de los datos (atribución exigida por la licencia CC BY 4.0 del INE). */
export const FUENTE_CODIGOS_POSTALES = datos.fuente;

let indice: Map<string, string[]> | null = null;

/** Normaliza un código postal español: quita espacios y repone el cero inicial perdido ("8001" → "08001"). */
export function normalizarCp(cp: string) {
  const v = cp.replace(/\s/g, "");
  if (/^\d{4}$/.test(v)) return "0" + v;
  return /^\d{5}$/.test(v) ? v : null;
}

/** Poblaciones (municipios) de un código postal español, con su provincia y comunidad autónoma. */
export function buscarCodigoPostal(cp: string): Poblacion[] {
  const codigo = normalizarCp(cp);
  if (!codigo) return [];
  indice ??= new Map((datos.cp as string[][]).map(([c, ...l]) => [c, l]));
  return (indice.get(codigo) ?? []).map((x) => {
    const prov = x.slice(0, 2);
    return { municipio: x.slice(2), provincia: PROVINCIAS[prov] ?? "", comunidad: COMUNIDADES[prov] ?? "" };
  });
}

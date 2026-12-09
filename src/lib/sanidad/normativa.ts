/**
 * Obligaciones con Sanidad del Real Decreto 742/2013 (criterios técnico-sanitarios de las piscinas).
 * Sin dependencias: se prueba aparte.
 *
 * - Art. 12 (incumplimientos): si un control da situación de cierre (anexo I), el vaso se cierra al baño hasta
 *   normalizarlo, se toman medidas correctoras, se informa a los usuarios y a la autoridad sanitaria si lo pide.
 * - Art. 13 (situaciones de incidencia): ahogamientos, lesiones medulares, quemaduras, electrocución… (anexo V, apdo. 7).
 *   El titular informa a la autoridad competente (la comunidad autónoma), que lo comunica al Ministerio en un mes.
 */

export const TIPOS_INCIDENCIA = {
  AHOGAMIENTO: "Ahogamiento",
  AHOGAMIENTO_MUERTE: "Ahogamiento con resultado de muerte",
  LESION_MEDULAR: "Lesión medular",
  TRAUMATISMO_CRANEAL: "Traumatismo craneoencefálico",
  QUEMADURA_GRAVE: "Quemadura grave",
  ELECTROCUCION: "Electrocución",
  INTOXICACION_QUIMICA: "Intoxicación por productos químicos",
  OTRA: "Otra",
} as const;
export type TipoIncidencia = keyof typeof TIPOS_INCIDENCIA;

export const ACCIONES_INCIDENCIA = {
  SIN_CIERRE: "Sin cierre",
  CIERRE_TEMPORAL: "Cierre temporal",
  CIERRE_DEFINITIVO: "Cierre definitivo",
} as const;
export type AccionIncidencia = keyof typeof ACCIONES_INCIDENCIA;

export const SEXOS = { HOMBRE: "Hombre", MUJER: "Mujer", VARIOS: "Varios" } as const;
export type Sexo = keyof typeof SEXOS;

export const esTipoIncidencia = (t: string): t is TipoIncidencia => t in TIPOS_INCIDENCIA;
export const esAccionIncidencia = (t: string): t is AccionIncidencia => t in ACCIONES_INCIDENCIA;
export const esSexo = (t: string): t is Sexo => t in SEXOS;

/**
 * Tipo de piscina del RD 742/2013 (art. 2), que pide el anexo V:
 * 1 = uso público con el baño como actividad principal (municipales, clubes, gimnasios);
 * 2 = uso público con el baño como actividad complementaria (hoteles, campings, alojamientos turísticos);
 * 3A = uso privado de comunidades de propietarios y similares; 3B = vivienda unifamiliar.
 */
export function tipoRD(tipo: "PRIVADA" | "COMUNITARIA" | "HOTEL" | "PUBLICA") {
  return ({ PUBLICA: "1", HOTEL: "2", COMUNITARIA: "3A", PRIVADA: "3B" } as const)[tipo];
}

/** En las piscinas 3B (vivienda) el anexo V no pide el nombre ni la dirección de la piscina. */
export const sinDatosDeLaPiscina = (tipo: "PRIVADA" | "COMUNITARIA" | "HOTEL" | "PUBLICA") => tipo === "PRIVADA";

export type DatosIncidencia = {
  tipo: TipoIncidencia;
  otraDescripcion: string | null;
  fecha: Date | null;
  afectados: number | null;
  sexo: Sexo | null;
  edad: string | null;
  accion: AccionIncidencia;
};

/** Qué falta o está mal en una incidencia antes de guardarla (null si está bien). */
export function problemaIncidencia(d: DatosIncidencia, ahora = new Date()): string | null {
  if (!d.fecha) return "Pon la fecha y hora de la incidencia";
  if (d.fecha.getTime() > ahora.getTime() + 5 * 60000) return "La fecha de la incidencia no puede ser futura";
  if (d.tipo === "OTRA" && !d.otraDescripcion) return "Explica qué tipo de incidencia ha sido";
  if (d.afectados == null || !Number.isInteger(d.afectados) || d.afectados < 1 || d.afectados > 999) return "Pon el número de afectados (1 o más)";
  if (d.edad && (d.edad.length > 40 || !/\d/.test(d.edad))) return "Escribe la edad en años (p. ej. «8» o «8 y 35»)";
  return null;
}

/**
 * Planes, precio y acceso de cada empresa a la app. Sin dependencias: se prueba aparte.
 * Precio provisional del plan de la V1 (pendiente de confirmar): prueba gratis de 30 días,
 * 29 €/mes con 1 técnico y hasta 60 piscinas, y 49 €/mes hasta 5 técnicos con piscinas ilimitadas.
 */

export const DIAS_PRUEBA = 30;
/** Días de margen tras un cobro fallido antes de cortar el acceso. */
export const DIAS_MARGEN_IMPAGO = 7;

export type Plan = "AUTONOMO" | "EQUIPO";

export const PLANES: Record<Plan, { nombre: string; precio: number; tecnicos: number; piscinas: number | null; resumen: string }> = {
  AUTONOMO: { nombre: "Autónomo", precio: 2900, tecnicos: 1, piscinas: 60, resumen: "1 técnico y hasta 60 piscinas" },
  EQUIPO: { nombre: "Equipo", precio: 4900, tecnicos: 5, piscinas: null, resumen: "Hasta 5 técnicos y piscinas ilimitadas" },
};

/** El plan más barato que cubre esos técnicos y piscinas activos (null si ninguno: más de 5 técnicos). */
export function planPara(tecnicos: number, piscinas: number): Plan | null {
  if (tecnicos <= PLANES.AUTONOMO.tecnicos && piscinas <= (PLANES.AUTONOMO.piscinas ?? Infinity)) return "AUTONOMO";
  if (tecnicos <= PLANES.EQUIPO.tecnicos) return "EQUIPO";
  return null;
}

/** Qué se pasa del plan: texto para avisar, o null si cabe. */
export function excesoPlan(plan: Plan, tecnicos: number, piscinas: number): string | null {
  const p = PLANES[plan];
  const partes: string[] = [];
  if (tecnicos > p.tecnicos) partes.push(`${tecnicos} técnicos activos (el plan ${p.nombre} incluye ${p.tecnicos})`);
  if (p.piscinas !== null && piscinas > p.piscinas) partes.push(`${piscinas} piscinas activas (el plan ${p.nombre} incluye ${p.piscinas})`);
  return partes.length ? `Tienes ${partes.join(" y ")}.` : null;
}

export const euros = (cent: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: cent % 100 ? 2 : 0 }).format(cent / 100);

export type EstadoSuscripcion = "SIN" | "ACTIVA" | "IMPAGADA" | "CANCELADA";
export type DatosSuscripcion = { pruebaHasta: Date | null; suscripcion: EstadoSuscripcion; pagadoHasta: Date | null };

export type Acceso =
  | { tipo: "libre" } // empresa propia: sin límite
  | { tipo: "prueba"; dias: number; hasta: Date }
  | { tipo: "activa" }
  | { tipo: "impagada"; hasta: Date }
  // sin pagar (prueba terminada, baja o impago): los datos se guardan, pero solo se puede ir a elegir plan
  | { tipo: "caducada"; motivo: "prueba-terminada" | "impago" | "cancelada" }
  | { tipo: "bloqueada" }; // la empresa no existe

const DIA = 86_400_000;

export function finPrueba(desde = new Date()) {
  return new Date(desde.getTime() + DIAS_PRUEBA * DIA);
}

/** Qué acceso tiene la empresa ahora. */
export function acceso(e: DatosSuscripcion, ahora = new Date()): Acceso {
  if (e.suscripcion === "ACTIVA") return { tipo: "activa" };
  if (e.suscripcion === "IMPAGADA") {
    const hasta = new Date((e.pagadoHasta ?? ahora).getTime() + DIAS_MARGEN_IMPAGO * DIA);
    return hasta > ahora ? { tipo: "impagada", hasta } : { tipo: "caducada", motivo: "impago" };
  }
  if (e.suscripcion === "CANCELADA") {
    return e.pagadoHasta && e.pagadoHasta > ahora ? { tipo: "activa" } : { tipo: "caducada", motivo: "cancelada" };
  }
  if (!e.pruebaHasta) return { tipo: "libre" };
  if (e.pruebaHasta > ahora) return { tipo: "prueba", hasta: e.pruebaHasta, dias: Math.ceil((e.pruebaHasta.getTime() - ahora.getTime()) / DIA) };
  return { tipo: "caducada", motivo: "prueba-terminada" };
}

/** Puede usar la app (en prueba, pagando, con margen por impago o sin límite). */
export const puedeUsar = (a: Acceso) => a.tipo !== "bloqueada" && a.tipo !== "caducada";

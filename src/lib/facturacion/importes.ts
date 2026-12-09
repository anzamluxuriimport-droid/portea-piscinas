/**
 * Importes de las facturas, en céntimos (enteros) para no arrastrar errores de coma flotante.
 * Las líneas pueden llevar distintos tipos de IVA (21 %, 10 %…): la cuota se calcula por tipo (art. 6 RD 1619/2012).
 */

export const TIPOS_IVA = [21, 10, 4, 0] as const;
/** Límite de la factura simplificada en este sector: 400 € IVA incluido (art. 4.1 RD 1619/2012). */
export const LIMITE_SIMPLIFICADA_CENT = 40000;

export function aCentimos(v: number | string): number {
  const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
  return Math.round(n * 100);
}

export function centDe(v: { toString(): string } | number | null | undefined): number {
  if (v === null || v === undefined) return 0;
  return aCentimos(typeof v === "number" ? v : v.toString());
}

/** Importe de una línea = cantidad × precio, redondeado al céntimo. */
export function importeLinea(cantidad: number, precioCent: number): number {
  return Math.round(cantidad * precioCent);
}

export type Tramo = { tipo: number; base: number; cuota: number };
export type Totales = { tramos: Tramo[]; base: number; cuota: number; total: number };

/** Totales de la factura: base y cuota por tipo de IVA (de mayor a menor), y totales. */
export function calcularTotales(lineas: { importe: number; ivaPct: number }[]): Totales {
  const porTipo = new Map<number, number>();
  for (const l of lineas) porTipo.set(l.ivaPct, (porTipo.get(l.ivaPct) ?? 0) + l.importe);
  const tramos = [...porTipo.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([tipo, base]) => ({ tipo, base, cuota: Math.round((base * tipo) / 100) }))
    .filter((t) => t.base !== 0);
  const base = tramos.reduce((a, t) => a + t.base, 0);
  const cuota = tramos.reduce((a, t) => a + t.cuota, 0);
  return { tramos, base, cuota, total: base + cuota };
}

/** Céntimos a "123.45" (formato de Verifactu). */
export function decimalAeat(cent: number): string {
  const signo = cent < 0 ? "-" : "";
  const a = Math.abs(cent);
  return `${signo}${Math.floor(a / 100)}.${String(a % 100).padStart(2, "0")}`;
}

/** Céntimos a "1.234,56 €". */
export function euros(cent: number): string {
  return (cent / 100).toLocaleString("es-ES", { style: "currency", currency: "EUR" });
}

/** «2026-12» → «diciembre de 2026». */
export function nombrePeriodo(periodo: string) {
  const [a, m] = periodo.split("-").map(Number);
  return new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(a, m - 1, 15)));
}

/** Primer instante y primer instante del mes siguiente (hora de Madrid aproximada por UTC+1/+2 en el servidor). */
export function limitesPeriodo(periodo: string, fechaMadrid: (s: string) => Date | null) {
  const [a, m] = periodo.split("-").map(Number);
  const sig = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
  return { desde: fechaMadrid(`${periodo}-01`)!, hasta: fechaMadrid(`${sig}-01`)! };
}

export const periodoValido = (p: string | null | undefined): p is string => !!p && /^20\d\d-(0[1-9]|1[0-2])$/.test(p);

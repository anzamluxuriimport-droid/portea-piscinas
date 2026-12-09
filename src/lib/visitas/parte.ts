import { PARAMETROS, type Medida } from "./calidad-agua";

/** Lee una medida escrita en el móvil («7,4», «0.8»). Devuelve null si está vacía y NaN si no es un número válido. */
export function leerMedida(valor: unknown): number | null {
  const v = String(valor ?? "").trim().replace(",", ".");
  if (v === "") return null;
  if (!/^-?\d+(\.\d+)?$/.test(v)) return Number.NaN;
  return Number(v);
}

/** Límites físicos razonables: evitan errores de tecleo (pH 74 en lugar de 7,4). */
export const LIMITES: Record<Medida, [number, number]> = {
  cloroLibre: [0, 20],
  cloroCombinado: [0, 20],
  bromo: [0, 30],
  ph: [0, 14],
  temperatura: [0, 50],
  turbidez: [0, 200],
  isocianurico: [0, 500],
  redox: [0, 1200],
  sal: [0, 50],
  humedadAire: [0, 100],
  temperaturaAire: [-10, 60],
};

export function medidaFueraDeLimites(clave: Medida, valor: number) {
  const [a, b] = LIMITES[clave];
  return valor < a || valor > b;
}

export const nombreMedida = (clave: Medida) => PARAMETROS[clave].nombre;

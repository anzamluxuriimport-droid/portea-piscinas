/**
 * Valores del agua según el Real Decreto 742/2013 (criterios técnico-sanitarios de las piscinas), anexo I,
 * y del aire en piscinas cubiertas (anexo II). BOE-A-2013-10580, texto consolidado.
 * Sin dependencias: se prueba aparte.
 *
 * - `min`/`max`: valor paramétrico (lo correcto).
 * - `cierre`: situación del anexo I que obliga a cerrar el vaso hasta normalizarlo (art. 12.3).
 * Para las piscinas privadas (tipo 3B) los valores son orientativos: se usan los mismos para avisar.
 */

export type Medida =
  | "cloroLibre"
  | "cloroCombinado"
  | "bromo"
  | "ph"
  | "temperatura"
  | "turbidez"
  | "isocianurico"
  | "redox"
  | "sal"
  | "humedadAire"
  | "temperaturaAire";

export type Parametro = {
  clave: Medida;
  nombre: string;
  unidad: string;
  /** valor paramétrico */
  min?: number;
  max?: number;
  /** condiciones de cierre del vaso (anexo I) */
  cierreMin?: number;
  cierreMax?: number;
  /** cifras decimales al escribirlo */
  decimales: number;
  ayuda?: string;
};

export const PARAMETROS: Record<Medida, Parametro> = {
  cloroLibre: { clave: "cloroLibre", nombre: "Cloro libre residual", unidad: "mg/L", min: 0.5, max: 2, cierreMin: 0, cierreMax: 5, decimales: 1 },
  cloroCombinado: { clave: "cloroCombinado", nombre: "Cloro combinado residual", unidad: "mg/L", max: 0.6, cierreMax: 3, decimales: 1 },
  bromo: { clave: "bromo", nombre: "Bromo total", unidad: "mg/L", min: 2, max: 5, cierreMax: 10, decimales: 1 },
  ph: { clave: "ph", nombre: "pH", unidad: "", min: 7.2, max: 8, cierreMin: 6, cierreMax: 9, decimales: 1 },
  temperatura: {
    clave: "temperatura", nombre: "Temperatura del agua", unidad: "°C", decimales: 1,
    ayuda: "En vasos climatizados: 24–30 °C (hasta 36 °C en hidromasaje); se cierra por encima de 40 °C.",
  },
  turbidez: { clave: "turbidez", nombre: "Turbidez", unidad: "UNF", max: 5, cierreMax: 20, decimales: 1 },
  isocianurico: { clave: "isocianurico", nombre: "Ácido isocianúrico", unidad: "mg/L", max: 75, cierreMax: 150, decimales: 0, ayuda: "Solo si se usa cloro estabilizado (tricloro o dicloro)." },
  redox: { clave: "redox", nombre: "Potencial redox", unidad: "mV", min: 250, max: 900, decimales: 0, ayuda: "Si el desinfectante no es cloro ni bromo." },
  sal: { clave: "sal", nombre: "Sal", unidad: "g/L", decimales: 1, ayuda: "Lo que pida el fabricante del clorador (normalmente 4–6 g/L)." },
  humedadAire: { clave: "humedadAire", nombre: "Humedad relativa del aire", unidad: "%", max: 65, decimales: 0, ayuda: "Solo piscinas cubiertas (anexo II)." },
  temperaturaAire: { clave: "temperaturaAire", nombre: "Temperatura del aire", unidad: "°C", decimales: 1, ayuda: "Cubiertas climatizadas: 1–2 °C por encima del agua (anexo II)." },
};

export type Tratamiento = "CLORO" | "SAL" | "BROMO" | "OXIGENO" | "OTRO";

/** Medidas que se piden en el parte según el tratamiento y si la piscina es interior. */
export function medidasPara(tratamiento: Tratamiento, interior: boolean): Medida[] {
  const desinfectante: Medida[] =
    tratamiento === "BROMO" ? ["bromo"] : tratamiento === "OXIGENO" || tratamiento === "OTRO" ? ["redox"] : ["cloroLibre", "cloroCombinado"];
  return [
    ...desinfectante,
    "ph",
    "temperatura",
    "turbidez",
    ...(tratamiento === "CLORO" ? (["isocianurico"] as Medida[]) : []),
    ...(tratamiento === "SAL" ? (["sal"] as Medida[]) : []),
    ...(interior ? (["humedadAire", "temperaturaAire"] as Medida[]) : []),
  ];
}

export type Estado = "ok" | "fuera" | "cierre";
export type Valores = Partial<Record<Medida, number | null>> & { transparente?: boolean | null; interior?: boolean; climatizada?: boolean };

/** Estado de una medida: correcta, fuera de rango o en situación de cierre del vaso. */
export function estadoMedida(clave: Medida, valor: number | null | undefined, ctx: { climatizada?: boolean; temperaturaAgua?: number | null } = {}): Estado | null {
  if (valor == null || !Number.isFinite(valor)) return null;
  if (clave === "temperatura") {
    if (!ctx.climatizada) return "ok";
    if (valor > 40) return "cierre";
    return valor < 24 || valor > 30 ? "fuera" : "ok";
  }
  if (clave === "temperaturaAire") {
    if (ctx.temperaturaAgua == null) return "ok";
    const d = valor - ctx.temperaturaAgua;
    return d < 1 || d > 2 ? "fuera" : "ok";
  }
  const p = PARAMETROS[clave];
  // cloro libre ausente (0) = cierre
  if (clave === "cloroLibre" && valor <= 0) return "cierre";
  if ((p.cierreMin !== undefined && clave !== "cloroLibre" && valor < p.cierreMin) || (p.cierreMax !== undefined && valor > p.cierreMax)) return "cierre";
  if ((p.min !== undefined && valor < p.min) || (p.max !== undefined && valor > p.max)) return "fuera";
  return "ok";
}

export type Aviso = { clave: Medida | "transparencia"; estado: Exclude<Estado, "ok">; texto: string };

const num = (n: number, d: number) => n.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });

export function verMedida(clave: Medida, valor: number) {
  const p = PARAMETROS[clave];
  return `${num(valor, p.decimales)}${p.unidad ? ` ${p.unidad}` : ""}`;
}

/** Texto del valor correcto: «0,5–2,0 mg/L», «≤ 0,6 mg/L». */
export function rangoTexto(clave: Medida) {
  const p = PARAMETROS[clave];
  const u = p.unidad ? ` ${p.unidad}` : "";
  if (p.min !== undefined && p.max !== undefined) return `${num(p.min, p.decimales || 1)}–${num(p.max, p.decimales || 1)}${u}`;
  if (p.max !== undefined) return `≤ ${num(p.max, p.decimales)}${u}`;
  if (p.min !== undefined) return `≥ ${num(p.min, p.decimales)}${u}`;
  if (clave === "temperatura") return "24–30 °C (climatizadas)";
  return "—";
}

/** Avisos de todas las medidas del parte (fuera de rango y cierre del vaso). */
export function evaluar(v: Valores): Aviso[] {
  const avisos: Aviso[] = [];
  for (const clave of Object.keys(PARAMETROS) as Medida[]) {
    const valor = v[clave];
    const e = estadoMedida(clave, valor, { climatizada: v.climatizada ?? v.interior, temperaturaAgua: v.temperatura });
    if (!e || e === "ok" || valor == null) continue;
    const p = PARAMETROS[clave];
    avisos.push({
      clave,
      estado: e,
      texto: e === "cierre"
        ? `${p.nombre}: ${verMedida(clave, valor)}. Situación de cierre del vaso (RD 742/2013, anexo I) hasta normalizarlo.`
        : `${p.nombre}: ${verMedida(clave, valor)}, fuera del valor correcto (${rangoTexto(clave)}).`,
    });
  }
  if (v.transparente === false) {
    avisos.push({ clave: "transparencia", estado: "cierre", texto: "No se ve bien el desagüe de fondo. Situación de cierre del vaso (RD 742/2013, anexo I)." });
  }
  return avisos;
}

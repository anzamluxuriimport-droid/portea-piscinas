import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { estadoMedida, medidasPara, PARAMETROS, type Medida, type Tratamiento } from "./calidad-agua";

/**
 * Libro de registro de autocontrol de una piscina de uso colectivo (RD 742/2013, art. 4.3),
 * con los controles de rutina que hace la empresa de mantenimiento. Sin dependencias de la base de datos: se prueba aparte.
 */

export type DatosLibro = {
  empresa: { razonSocial: string; nif: string; direccion: string };
  titular: { nombre: string; nif: string | null; direccion: string | null };
  piscina: { nombre: string; direccion: string; tipo: string; ubicacion: "EXTERIOR" | "INTERIOR"; climatizada: boolean; volumenM3: number | null; tratamiento: Tratamiento };
  desde: Date;
  hasta: Date;
  generado: Date;
  visitas: {
    fecha: Date;
    tecnico: string;
    valores: Partial<Record<Medida, number | null>>;
    transparente: boolean | null;
    medidasCorrectoras: string | null;
    observaciones: string | null;
    cierre: boolean;
    anulada: { en: Date; motivo: string | null } | null;
  }[];
};

const A4H: [number, number] = [841.89, 595.28];
const M = 32;
const GRIS = rgb(0.38, 0.4, 0.45);
const LINEA = rgb(0.78, 0.8, 0.83);
const NARANJA = rgb(0.933, 0.416, 0.122);
const ROJO = rgb(0.75, 0.1, 0.1);
const AMBAR = rgb(0.65, 0.4, 0);

/** Las fuentes estándar de PDF solo admiten WinAnsi. */
export function texto(s: string | null | undefined): string {
  if (!s) return "";
  return s.normalize("NFC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/[^\x20-\x7E\xA0-\xFF€\n]/g, "?");
}

export const fmt = (d: Date, hora = false) =>
  new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", day: "2-digit", month: "2-digit", year: "numeric", ...(hora ? { hour: "2-digit", minute: "2-digit" } : {}) }).format(d);
export const hora = (d: Date) => new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" }).format(d);
const n = (v: number, dec: number) => v.toLocaleString("es-ES", { minimumFractionDigits: dec, maximumFractionDigits: dec });

export function partir(t: string, f: PDFFont, tam: number, ancho: number): string[] {
  const out: string[] = [];
  for (const par of texto(t).split("\n")) {
    let linea = "";
    for (const pal of par.split(/\s+/)) {
      const prueba = linea ? `${linea} ${pal}` : pal;
      if (f.widthOfTextAtSize(prueba, tam) <= ancho) linea = prueba;
      else {
        if (linea) out.push(linea);
        linea = pal;
      }
    }
    out.push(linea);
  }
  return out;
}

const ABREV: Record<Medida, string> = {
  cloroLibre: "Cl libre",
  cloroCombinado: "Cl comb.",
  bromo: "Bromo",
  ph: "pH",
  temperatura: "T agua",
  turbidez: "Turbidez",
  isocianurico: "Isocian.",
  redox: "Redox",
  sal: "Sal",
  humedadAire: "HR aire",
  temperaturaAire: "T aire",
};

export async function libroRegistroPdf(d: DatosLibro): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(texto(`Libro de registro - ${d.piscina.nombre}`));
  pdf.setAuthor(texto(d.empresa.razonSocial));
  pdf.setCreator("Portea Piscinas");
  pdf.setCreationDate(d.generado);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const interior = d.piscina.ubicacion === "INTERIOR";

  const medidas = medidasPara(d.piscina.tratamiento, interior);
  // también las que aparezcan en partes antiguos aunque ahora no se pidan
  for (const c of Object.keys(PARAMETROS) as Medida[]) if (!medidas.includes(c) && d.visitas.some((v) => v.valores[c] != null)) medidas.push(c);

  const cols = [
    { t: "Fecha", w: 54 },
    { t: "Hora", w: 32 },
    ...medidas.map((c) => ({ t: `${ABREV[c]}${PARAMETROS[c].unidad ? `\n${PARAMETROS[c].unidad}` : ""}`, w: 44 })),
    { t: "Transp.", w: 38 },
  ];
  const fijo = cols.reduce((a, c) => a + c.w, 0);
  const anchoTotal = A4H[0] - 2 * M;
  const wTecnico = 70;
  const wInc = Math.max(120, anchoTotal - fijo - wTecnico);
  cols.push({ t: "Técnico", w: wTecnico }, { t: "Incidencias y medidas correctoras", w: wInc });

  let page: PDFPage = pdf.addPage(A4H);
  let y = A4H[1] - M;
  let numPagina = 1;

  const escribir = (t: string, x: number, yy: number, o: { tam?: number; b?: boolean; color?: ReturnType<typeof rgb> } = {}) =>
    page.drawText(texto(t), { x, y: yy, size: o.tam ?? 8, font: o.b ? negrita : normal, color: o.color });

  function cabeceraTabla() {
    const alto = 22;
    page.drawRectangle({ x: M, y: y - alto, width: anchoTotal, height: alto, color: rgb(0.96, 0.96, 0.97) });
    let x = M;
    for (const c of cols) {
      c.t.split("\n").forEach((l, i) => escribir(l, x + 3, y - 9 - i * 8, { tam: 7, b: i === 0, color: i ? GRIS : undefined }));
      x += c.w;
    }
    y -= alto;
  }

  function pie() {
    escribir(`${d.empresa.razonSocial} · ${d.piscina.nombre} · Generado el ${fmt(d.generado, true)} con Portea Piscinas`, M, 16, { tam: 7, color: GRIS });
    escribir(`Página ${numPagina}`, A4H[0] - M - 40, 16, { tam: 7, color: GRIS });
  }

  // Encabezado
  page.drawRectangle({ x: M, y: y - 3, width: 4, height: 18, color: NARANJA });
  escribir("Libro de registro de autocontrol de la piscina", M + 10, y + 1 - 12, { tam: 14, b: true });
  y -= 22;
  escribir(`Real Decreto 742/2013, art. 4.3 · Controles de rutina · Del ${fmt(d.desde)} al ${fmt(d.hasta)}`, M + 10, y - 8, { tam: 8.5, color: GRIS });
  y -= 22;

  const bloques: [string, string[]][] = [
    ["Titular de la piscina", [d.titular.nombre, d.titular.nif ? `NIF: ${d.titular.nif}` : "", d.titular.direccion ?? ""]],
    ["Piscina / vaso", [d.piscina.nombre, d.piscina.direccion, `${d.piscina.tipo} · ${interior ? "Cubierta" : "Descubierta"}${d.piscina.climatizada ? ", climatizada" : ""}${d.piscina.volumenM3 ? ` · ${n(d.piscina.volumenM3, 0)} m³` : ""}`]],
    ["Mantenimiento", [d.empresa.razonSocial, `NIF: ${d.empresa.nif}`, d.empresa.direccion]],
  ];
  const wb = anchoTotal / 3;
  bloques.forEach(([t, l], i) => {
    const x = M + i * wb;
    escribir(t.toUpperCase(), x, y - 8, { tam: 7, b: true, color: GRIS });
    l.filter(Boolean).forEach((s, j) => escribir(partir(s, normal, 8.5, wb - 12)[0] ?? "", x, y - 20 - j * 11, { tam: 8.5, b: j === 0 }));
  });
  y -= 60;

  // Valores de referencia
  const refs = medidas
    .map((c) => {
      const p = PARAMETROS[c];
      const u = p.unidad ? ` ${p.unidad}` : "";
      if (c === "temperatura") return "T agua (climatizadas): 24-30 °C";
      if (c === "temperaturaAire") return "T aire: 1-2 °C sobre el agua";
      if (p.min != null && p.max != null) return `${ABREV[c]}: ${n(p.min, 1)}-${n(p.max, 1)}${u}`;
      if (p.max != null) return `${ABREV[c]}: <= ${n(p.max, p.decimales)}${u}`;
      return null;
    })
    .filter(Boolean)
    .join(" · ");
  for (const l of partir(`Valores paramétricos (anexos I y II): ${refs} · Transparencia: desagüe de fondo bien visible.`, normal, 7.5, anchoTotal)) {
    escribir(l, M, y - 8, { tam: 7.5, color: GRIS });
    y -= 10;
  }
  escribir("En rojo, situación de cierre del vaso (anexo I); en ámbar, fuera del valor paramétrico.", M, y - 8, { tam: 7.5, color: GRIS });
  y -= 18;

  cabeceraTabla();

  if (!d.visitas.length) {
    escribir("No hay controles anotados en este periodo.", M + 3, y - 14, { tam: 9, color: GRIS });
    y -= 24;
  }

  for (const v of d.visitas) {
    const inc = [
      v.anulada ? `ANULADO el ${fmt(v.anulada.en)}: ${v.anulada.motivo ?? ""}` : "",
      v.cierre && !v.anulada ? "Situación de cierre del vaso." : "",
      v.medidasCorrectoras ? `Medidas: ${v.medidasCorrectoras}` : "",
      v.observaciones ? `Obs.: ${v.observaciones}` : "",
    ].filter(Boolean).join("\n");
    const lineasInc = inc ? partir(inc, normal, 7, wInc - 6) : [];
    const lineasTec = partir(v.tecnico, normal, 7.5, wTecnico - 6).slice(0, 2);
    const alto = Math.max(16, 6 + Math.max(lineasInc.length, lineasTec.length, 1) * 8.5);
    if (y - alto < M + 20) {
      pie();
      page = pdf.addPage(A4H);
      numPagina++;
      y = A4H[1] - M;
      cabeceraTabla();
    }
    const color = v.anulada ? GRIS : undefined;
    let x = M;
    const base = y - 11;
    escribir(fmt(v.fecha), x + 3, base, { color }); x += cols[0].w;
    escribir(hora(v.fecha), x + 3, base, { color }); x += cols[1].w;
    for (const c of medidas) {
      const val = v.valores[c];
      if (val != null) {
        const e = estadoMedida(c, val, { climatizada: d.piscina.climatizada || interior, temperaturaAgua: v.valores.temperatura ?? null });
        escribir(n(val, PARAMETROS[c].decimales), x + 3, base, { b: e !== "ok", color: v.anulada ? GRIS : e === "cierre" ? ROJO : e === "fuera" ? AMBAR : undefined });
      } else escribir("-", x + 3, base, { color: GRIS });
      x += 44;
    }
    escribir(v.transparente == null ? "-" : v.transparente ? "Sí" : "No", x + 3, base, { b: v.transparente === false, color: v.anulada ? GRIS : v.transparente === false ? ROJO : undefined });
    x += 38;
    lineasTec.forEach((l, i) => escribir(l, x + 3, base - i * 8.5, { tam: 7.5, color }));
    x += wTecnico;
    lineasInc.forEach((l, i) => escribir(l, x + 3, base - i * 8.5, { tam: 7, color: v.anulada ? GRIS : undefined }));
    y -= alto;
    page.drawLine({ start: { x: M, y }, end: { x: M + anchoTotal, y }, thickness: 0.4, color: LINEA });
    if (v.anulada) page.drawLine({ start: { x: M + 2, y: y + alto / 2 }, end: { x: M + fijo - 2, y: y + alto / 2 }, thickness: 0.6, color: GRIS });
  }

  y -= 14;
  const notas = [
    "Los controles de rutina se anotan antes de abrir la piscina al público. Los análisis periódicos (mensuales, en laboratorio) y las revisiones del equipo se conservan aparte, con su informe.",
    "Cada anotación es inalterable una vez guardada: las correcciones se hacen anulando el registro con su motivo, que sigue apareciendo en este libro.",
    "Este libro debe estar a disposición de la autoridad sanitaria y de los usuarios (RD 742/2013, arts. 4.3 y 14).",
  ];
  for (const t of notas) {
    for (const l of partir(t, normal, 7.5, anchoTotal)) {
      if (y < M + 24) {
        pie();
        page = pdf.addPage(A4H);
        numPagina++;
        y = A4H[1] - M;
      }
      escribir(l, M, y - 8, { tam: 7.5, color: GRIS });
      y -= 10;
    }
  }
  pie();
  return pdf.save();
}

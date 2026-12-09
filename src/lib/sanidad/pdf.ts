import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { estadoMedida, PARAMETROS, rangoTexto, verMedida, type Medida, type Tratamiento } from "@/lib/visitas/calidad-agua";
import { fmt, hora, partir, texto } from "@/lib/visitas/libro-pdf";
import { ACCIONES_INCIDENCIA, sinDatosDeLaPiscina, tipoRD, TIPOS_INCIDENCIA, SEXOS, type AccionIncidencia, type Sexo, type TipoIncidencia } from "./normativa";

/**
 * Documentos para Sanidad (RD 742/2013):
 * - comunicado de cierre del vaso tras un control con situación de cierre (art. 12), con el aviso para los usuarios (art. 14.b);
 * - notificación de una situación de incidencia con los datos del anexo V (art. 13).
 * Sin dependencias de la base de datos: se prueban aparte.
 */

type TipoPiscina = "PRIVADA" | "COMUNITARIA" | "HOTEL" | "PUBLICA";

export type DatosComunes = {
  empresa: { razonSocial: string; nif: string; direccion: string; telefono: string | null; email: string | null };
  titular: { nombre: string; nif: string | null; direccion: string | null; telefono: string | null };
  piscina: {
    nombre: string;
    direccion: string;
    municipio: string;
    provincia: string;
    comunidad: string | null;
    tipo: TipoPiscina;
    tipoTexto: string;
    ubicacion: "EXTERIOR" | "INTERIOR";
    climatizada: boolean;
  };
  generado: Date;
};

export type DatosCierre = DatosComunes & {
  control: {
    fecha: Date;
    tecnico: string;
    tratamiento: Tratamiento;
    valores: Partial<Record<Medida, number | null>>;
    transparente: boolean | null;
    medidasCorrectoras: string | null;
    observaciones: string | null;
  };
};

export type DatosNotificacion = DatosComunes & {
  incidencia: {
    fecha: Date;
    tipo: TipoIncidencia;
    otraDescripcion: string | null;
    afectados: number;
    sexo: Sexo | null;
    edad: string | null;
    accion: AccionIncidencia;
    descripcion: string | null;
    medidas: string | null;
    notificadaEn: Date | null;
  };
};

const A4: [number, number] = [595.28, 841.89];
const M = 44;
const ANCHO = A4[0] - 2 * M;
const GRIS = rgb(0.38, 0.4, 0.45);
const LINEA = rgb(0.78, 0.8, 0.83);
const FONDO = rgb(0.96, 0.96, 0.97);
const NARANJA = rgb(0.933, 0.416, 0.122);
const ROJO = rgb(0.75, 0.1, 0.1);
const AMBAR = rgb(0.65, 0.4, 0);

type Color = ReturnType<typeof rgb>;

/** Hoja A4 vertical con salto de página automático. */
class Hoja {
  page!: PDFPage;
  y = 0;
  numero = 0;
  constructor(private pdf: PDFDocument, private normal: PDFFont, private negrita: PDFFont, private pie: string) {
    this.nueva();
  }
  nueva() {
    if (this.page) this.escribirPie();
    this.page = this.pdf.addPage(A4);
    this.numero++;
    this.y = A4[1] - M;
  }
  private escribirPie() {
    this.texto(this.pie, M, 24, { tam: 7, color: GRIS });
    this.texto(`Página ${this.numero}`, A4[0] - M - 40, 24, { tam: 7, color: GRIS });
  }
  terminar() {
    this.escribirPie();
  }
  /** Asegura sitio para `alto` puntos; si no cabe, pasa de página. */
  sitio(alto: number) {
    if (this.y - alto < M + 20) this.nueva();
  }
  texto(t: string, x: number, y: number, o: { tam?: number; b?: boolean; color?: Color } = {}) {
    this.page.drawText(texto(t), { x, y, size: o.tam ?? 9, font: o.b ? this.negrita : this.normal, color: o.color });
  }
  /** Párrafo con saltos de línea; devuelve las líneas escritas. */
  parrafo(t: string, o: { tam?: number; b?: boolean; color?: Color; x?: number; ancho?: number; interlinea?: number } = {}) {
    const tam = o.tam ?? 9;
    const il = o.interlinea ?? tam * 1.35;
    const lineas = partir(t, o.b ? this.negrita : this.normal, tam, o.ancho ?? ANCHO - (o.x ? o.x - M : 0));
    for (const l of lineas) {
      this.sitio(il);
      this.texto(l, o.x ?? M, this.y - tam, { tam, b: o.b, color: o.color });
      this.y -= il;
    }
    return lineas.length;
  }
  titulo(t: string, sub: string) {
    this.page.drawRectangle({ x: M, y: this.y - 20, width: 4, height: 22, color: NARANJA });
    this.texto(t, M + 12, this.y - 16, { tam: 16, b: true });
    this.y -= 30;
    this.parrafo(sub, { tam: 8.5, color: GRIS, x: M + 12 });
    this.y -= 10;
  }
  seccion(t: string) {
    this.sitio(40);
    this.y -= 6;
    this.texto(t.toUpperCase(), M, this.y - 8, { tam: 7.5, b: true, color: GRIS });
    this.y -= 13;
    this.page.drawLine({ start: { x: M, y: this.y }, end: { x: M + ANCHO, y: this.y }, thickness: 0.5, color: LINEA });
    this.y -= 6;
  }
  /** Bloques de datos en columnas: [título, líneas]. */
  bloques(bs: [string, string[]][]) {
    const w = ANCHO / bs.length;
    const alto = 14 + Math.max(...bs.map(([, l]) => l.filter(Boolean).length)) * 12;
    this.sitio(alto);
    bs.forEach(([t, l], i) => {
      const x = M + i * w;
      this.texto(t.toUpperCase(), x, this.y - 8, { tam: 7, b: true, color: GRIS });
      l.filter(Boolean).forEach((s, j) => this.texto(partir(s, this.normal, 8.5, w - 12)[0] ?? "", x, this.y - 21 - j * 12, { tam: 8.5, b: j === 0 }));
    });
    this.y -= alto + 6;
  }
  /** Filas «campo: valor» con fondo alterno. */
  campos(filas: [string, string][], anchoCampo = 170) {
    filas.forEach(([c, v], i) => {
      const lineas = partir(v || "—", this.normal, 9, ANCHO - anchoCampo - 12);
      const alto = Math.max(18, 8 + lineas.length * 12);
      this.sitio(alto);
      if (i % 2 === 0) this.page.drawRectangle({ x: M, y: this.y - alto, width: ANCHO, height: alto, color: FONDO });
      this.texto(c, M + 6, this.y - 12.5, { tam: 8.5, b: true });
      lineas.forEach((l, j) => this.texto(l, M + anchoCampo, this.y - 12.5 - j * 12, { tam: 9 }));
      this.y -= alto;
    });
    this.y -= 6;
  }
  /** Lista de opciones con casilla marcada. */
  casillas(opciones: string[], marcada: number, columnas = 2) {
    const w = ANCHO / columnas;
    for (let i = 0; i < opciones.length; i += columnas) {
      this.sitio(16);
      for (let c = 0; c < columnas && i + c < opciones.length; c++) {
        const x = M + c * w + 6;
        this.page.drawRectangle({ x, y: this.y - 12, width: 9, height: 9, borderColor: GRIS, borderWidth: 0.8 });
        if (i + c === marcada) this.texto("X", x + 1.8, this.y - 10.6, { tam: 8.5, b: true });
        this.texto(opciones[i + c], x + 15, this.y - 11, { tam: 9, b: i + c === marcada });
      }
      this.y -= 16;
    }
    this.y -= 4;
  }
  /** Cuadro para escribir a mano si no hay texto. */
  cuadro(t: string | null, alto = 60) {
    if (t) {
      this.parrafo(t, { x: M + 6, ancho: ANCHO - 12 });
      this.y -= 6;
      return;
    }
    this.sitio(alto);
    this.page.drawRectangle({ x: M, y: this.y - alto, width: ANCHO, height: alto, borderColor: LINEA, borderWidth: 0.8 });
    this.y -= alto + 8;
  }
  firmas(quien: string[]) {
    this.sitio(80);
    this.y -= 10;
    const w = ANCHO / quien.length;
    quien.forEach((q, i) => {
      const x = M + i * w;
      this.page.drawLine({ start: { x, y: this.y - 50 }, end: { x: x + w - 24, y: this.y - 50 }, thickness: 0.6, color: GRIS });
      this.texto(q, x, this.y - 62, { tam: 8, color: GRIS });
    });
    this.y -= 72;
  }
}

async function crear(titulo: string, d: DatosComunes) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(texto(titulo));
  pdf.setAuthor(texto(d.empresa.razonSocial));
  pdf.setCreator("Portea Piscinas");
  pdf.setCreationDate(d.generado);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const h = new Hoja(pdf, normal, negrita, `${d.empresa.razonSocial} · ${d.piscina.nombre} · Generado el ${fmt(d.generado, true)} con Portea Piscinas`);
  return { pdf, h, normal, negrita };
}

const lugar = (p: DatosComunes["piscina"]) => [p.municipio, p.provincia, p.comunidad].filter(Boolean).join(" · ");

function bloquesComunes(h: Hoja, d: DatosComunes) {
  const p = d.piscina;
  h.bloques([
    ["Titular de la piscina", [d.titular.nombre, d.titular.nif ? `NIF: ${d.titular.nif}` : "", d.titular.direccion ?? "", d.titular.telefono ? `Tel.: ${d.titular.telefono}` : ""]],
    ["Piscina / vaso", [p.nombre, p.direccion, lugar(p), `Tipo ${tipoRD(p.tipo)} (${p.tipoTexto}) · ${p.ubicacion === "INTERIOR" ? "Cubierta" : "Descubierta"}${p.climatizada ? ", climatizada" : ""}`]],
    ["Mantenimiento", [d.empresa.razonSocial, `NIF: ${d.empresa.nif}`, d.empresa.direccion, [d.empresa.telefono, d.empresa.email].filter(Boolean).join(" · ")]],
  ]);
}

/** Medidas que se anotaron en el control, en el orden de la tabla de parámetros. */
function medidasAnotadas(v: Partial<Record<Medida, number | null>>) {
  return (Object.keys(PARAMETROS) as Medida[]).filter((c) => v[c] != null);
}

/** Causas del cierre (anexo I) en el control. */
export function causasCierre(c: DatosCierre["control"], climatizada: boolean): string[] {
  const out: string[] = [];
  for (const k of medidasAnotadas(c.valores)) {
    const val = c.valores[k]!;
    if (estadoMedida(k, val, { climatizada, temperaturaAgua: c.valores.temperatura ?? null }) === "cierre") out.push(`${PARAMETROS[k].nombre}: ${verMedida(k, val)}`);
  }
  if (c.transparente === false) out.push("Transparencia: no se ve bien el desagüe de fondo");
  return out;
}

/** Comunicado de cierre del vaso (art. 12) y aviso a los usuarios (art. 14.b), en dos páginas. */
export async function comunicadoCierrePdf(d: DatosCierre): Promise<Uint8Array> {
  const { pdf, h } = await crear(`Cierre del vaso - ${d.piscina.nombre}`, d);
  const c = d.control;
  const climatizada = d.piscina.climatizada || d.piscina.ubicacion === "INTERIOR";
  const causas = causasCierre(c, climatizada);

  h.titulo("Cierre del vaso al baño", "Comunicación de incumplimiento · Real Decreto 742/2013, de 27 de septiembre, art. 12 y anexo I");
  bloquesComunes(h, d);

  h.seccion("Control que obliga al cierre");
  h.campos([
    ["Fecha y hora del control", `${fmt(c.fecha)} a las ${hora(c.fecha)}`],
    ["Hecho por", c.tecnico],
    ["Motivo del cierre", causas.join("\n") || "Situación de cierre del vaso"],
  ]);

  h.seccion("Valores medidos");
  const cols = [M + 6, M + 210, M + 310, M + 420];
  h.sitio(18);
  h.page.drawRectangle({ x: M, y: h.y - 16, width: ANCHO, height: 16, color: FONDO });
  ["Parámetro", "Valor", "Valor paramétrico", "Estado"].forEach((t, i) => h.texto(t, cols[i], h.y - 11, { tam: 8, b: true }));
  h.y -= 16;
  const filas: [string, string, string, "ok" | "fuera" | "cierre"][] = medidasAnotadas(c.valores).map((k) => {
    const val = c.valores[k]!;
    return [PARAMETROS[k].nombre, verMedida(k, val), rangoTexto(k), estadoMedida(k, val, { climatizada, temperaturaAgua: c.valores.temperatura ?? null }) ?? "ok"];
  });
  if (c.transparente != null) filas.push(["Transparencia", c.transparente ? "Se ve el fondo" : "No se ve el fondo", "Desagüe de fondo visible", c.transparente ? "ok" : "cierre"]);
  for (const [nom, val, ref, e] of filas) {
    h.sitio(16);
    const color = e === "cierre" ? ROJO : e === "fuera" ? AMBAR : undefined;
    h.texto(nom, cols[0], h.y - 11, { tam: 8.5 });
    h.texto(val, cols[1], h.y - 11, { tam: 8.5, b: e !== "ok", color });
    h.texto(ref, cols[2], h.y - 11, { tam: 8.5, color: GRIS });
    h.texto(e === "cierre" ? "Cierre" : e === "fuera" ? "Fuera de rango" : "Correcto", cols[3], h.y - 11, { tam: 8.5, b: e !== "ok", color });
    h.y -= 16;
    h.page.drawLine({ start: { x: M, y: h.y }, end: { x: M + ANCHO, y: h.y }, thickness: 0.3, color: LINEA });
  }
  h.y -= 6;

  h.seccion("Medidas correctoras y preventivas");
  h.cuadro(c.medidasCorrectoras);
  if (c.observaciones) {
    h.seccion("Observaciones");
    h.cuadro(c.observaciones);
  }

  h.seccion("Qué hay que hacer");
  const pasos = [
    "El vaso queda cerrado al baño hasta que un nuevo control dé valores correctos (art. 12.3). La reapertura se anota en el libro de registro.",
    "Informar a los usuarios: colgar la hoja «Piscina cerrada al baño» en un lugar visible (art. 14.b).",
    `Comunicar el incumplimiento a la autoridad sanitaria${d.piscina.comunidad ? ` de ${d.piscina.comunidad}` : ""} cuando lo exija su normativa (art. 12.1), adjuntando este documento.`,
    "Investigar la causa y conservar este documento junto al libro de registro.",
  ];
  pasos.forEach((t, i) => h.parrafo(`${i + 1}. ${t}`, { x: M + 6, ancho: ANCHO - 12 }));
  h.firmas([`Técnico: ${c.tecnico}`, `Titular: ${d.titular.nombre}`]);

  // Aviso para los usuarios
  h.nueva();
  h.page.drawRectangle({ x: M, y: h.y - 70, width: ANCHO, height: 70, color: ROJO });
  h.texto("PISCINA CERRADA AL BAÑO", M + 24, h.y - 44, { tam: 26, b: true, color: rgb(1, 1, 1) });
  h.y -= 100;
  h.parrafo(d.piscina.nombre, { tam: 16, b: true });
  h.y -= 8;
  h.parrafo(
    `Desde el ${fmt(c.fecha)} a las ${hora(c.fecha)} el agua de esta piscina no cumple los criterios sanitarios del Real Decreto 742/2013. Por su seguridad, el vaso está cerrado al baño mientras se corrige.`,
    { tam: 12, interlinea: 17 },
  );
  h.y -= 10;
  if (causas.length) {
    h.parrafo("Motivo:", { tam: 12, b: true });
    causas.forEach((t) => h.parrafo(`· ${t}`, { tam: 12, interlinea: 17, x: M + 10 }));
    h.y -= 10;
  }
  if (c.medidasCorrectoras) {
    h.parrafo("Qué se está haciendo:", { tam: 12, b: true });
    h.parrafo(c.medidasCorrectoras, { tam: 12, interlinea: 17 });
    h.y -= 10;
  }
  h.parrafo("Se volverá a abrir cuando los controles den valores correctos. No se bañe mientras esté cerrada.", { tam: 12, b: true, interlinea: 17 });
  h.y -= 20;
  h.parrafo(`Titular: ${d.titular.nombre}${d.titular.telefono ? ` · Tel. ${d.titular.telefono}` : ""}`, { tam: 10, color: GRIS });
  h.parrafo(`Mantenimiento: ${d.empresa.razonSocial}${d.empresa.telefono ? ` · Tel. ${d.empresa.telefono}` : ""}`, { tam: 10, color: GRIS });
  h.terminar();
  return pdf.save();
}

/** Notificación de una situación de incidencia con los campos del anexo V (art. 13). */
export async function notificacionIncidenciaPdf(d: DatosNotificacion): Promise<Uint8Array> {
  const { pdf, h } = await crear(`Notificación de incidencia - ${d.piscina.nombre}`, d);
  const i = d.incidencia;
  const p = d.piscina;
  const sinPiscina = sinDatosDeLaPiscina(p.tipo);

  h.titulo("Notificación de situación de incidencia en piscina", "Real Decreto 742/2013, de 27 de septiembre, art. 13 y anexo V · A la autoridad sanitaria de la comunidad autónoma");

  h.seccion("Datos de la notificación (anexo V)");
  h.campos([
    ["1. Comunidad autónoma", p.comunidad ?? ""],
    ["2. Provincia", p.provincia],
    ["3. Municipio", p.municipio],
    ["4. Tipo de piscina", `${tipoRD(p.tipo)} (${p.tipoTexto})`],
    ["5. Denominación", sinPiscina ? "No procede (tipo 3B)" : p.nombre],
    ["6. Dirección postal", sinPiscina ? "No procede (tipo 3B)" : p.direccion],
  ]);

  h.texto("7. Tipo de incidencia", M + 6, h.y - 10, { tam: 8.5, b: true });
  h.y -= 16;
  const tipos = Object.keys(TIPOS_INCIDENCIA) as TipoIncidencia[];
  h.casillas(tipos.map((t) => (t === "OTRA" ? `Otra${i.tipo === "OTRA" && i.otraDescripcion ? `: ${i.otraDescripcion}` : " (especificar)"}` : TIPOS_INCIDENCIA[t])), tipos.indexOf(i.tipo));

  h.campos([
    ["8. Fecha de la incidencia", `${fmt(i.fecha)} a las ${hora(i.fecha)}`],
    ["9. Número de afectados", String(i.afectados)],
    ["10. Sexo", i.sexo ? SEXOS[i.sexo] : ""],
    ["11. Edad", i.edad ? `${i.edad}${/^\d+$/.test(i.edad.trim()) ? " años" : ""}` : ""],
  ]);

  h.texto("12. Acciones", M + 6, h.y - 10, { tam: 8.5, b: true });
  h.y -= 16;
  const acciones = Object.keys(ACCIONES_INCIDENCIA) as AccionIncidencia[];
  h.casillas(acciones.map((a) => ACCIONES_INCIDENCIA[a]), acciones.indexOf(i.accion), 3);

  h.campos([
    ["13. Fecha de la notificación", i.notificadaEn ? fmt(i.notificadaEn) : ""],
    ["14. Quién notifica", `${d.titular.nombre}${d.titular.nif ? ` (NIF ${d.titular.nif})` : ""}, titular de la piscina`],
  ]);

  h.seccion("Qué ha pasado");
  h.cuadro(i.descripcion, 70);
  h.seccion("Medidas correctoras y preventivas (art. 13)");
  h.cuadro(i.medidas, 70);

  h.seccion("Contacto");
  h.campos([
    ["Titular", [d.titular.nombre, d.titular.telefono].filter(Boolean).join(" · ")],
    ["Empresa de mantenimiento", [d.empresa.razonSocial, d.empresa.telefono, d.empresa.email].filter(Boolean).join(" · ")],
  ]);

  h.parrafo(
    "Este documento lo presenta el titular de la piscina ante la autoridad sanitaria de su comunidad autónoma, que lo comunica al Ministerio de Sanidad en el plazo de un mes (art. 13). No incluye nombres ni datos que identifiquen a los afectados.",
    { tam: 7.5, color: GRIS },
  );
  h.firmas([`Titular: ${d.titular.nombre}`, "Fecha"]);
  h.terminar();
  return pdf.save();
}

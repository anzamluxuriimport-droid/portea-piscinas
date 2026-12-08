import { PDFDocument, PDFFont, StandardFonts, degrees, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { texto } from "@/lib/visitas/libro-pdf";
import { euros, type Tramo } from "./importes";

const fecha = (d: Date) => new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);

/**
 * PDF de la factura con el contenido del art. 6 del RD 1619/2012 (Reglamento de facturación)
 * y el QR tributario al principio, de 30 a 40 mm (Orden HAC/1177/2024).
 */

export type DatosPdfFactura = {
  numSerie: string;
  tipo: "F1" | "F2" | "R4";
  fechaExpedicion: Date;
  fechaOperacion?: Date | null;
  emisor: { nombre: string; nif: string; direccion: string; telefono?: string | null; email?: string | null };
  cliente: { nombre: string; nif: string | null; direccion: string | null };
  lineas: { concepto: string; cantidad: number; precio: number; ivaPct: number; importe: number }[];
  tramos: Tramo[];
  base: number;
  cuota: number;
  total: number;
  rectificada?: { numSerie: string; fechaExpedicion: Date; motivo: string | null } | null;
  observaciones?: string | null;
  formaPago?: string | null;
  vencimiento?: Date | null;
  urlQr: string;
  /** true si los registros se envían a la AEAT (modo VERI*FACTU): se imprime la leyenda. */
  verifactu: boolean;
  anulada?: boolean;
  /** Vista previa de un borrador: sin número, sin QR y con marca de agua "BORRADOR - SIN VALIDEZ". */
  borrador?: boolean;
};

const A4: [number, number] = [595.28, 841.89];
const M = 40;
const GRIS = rgb(0.35, 0.35, 0.35);
const LINEA = rgb(0.75, 0.75, 0.75);
const MM = 72 / 25.4;

function partir(t: string, f: PDFFont, tam: number, ancho: number): string[] {
  const out: string[] = [];
  for (const p of texto(t).split("\n")) {
    let a = "";
    for (const w of p.split(/\s+/)) {
      const prueba = a ? `${a} ${w}` : w;
      if (f.widthOfTextAtSize(prueba, tam) <= ancho) a = prueba;
      else {
        if (a) out.push(a);
        a = w;
      }
    }
    out.push(a);
  }
  return out;
}

function cantidadTxt(n: number) {
  return n.toLocaleString("es-ES", { maximumFractionDigits: 3 });
}

export async function generarPdfFactura(d: DatosPdfFactura): Promise<Uint8Array> {
  const pdf = await PDFDocument.create({ updateMetadata: false });
  const titulo = d.tipo === "F1" ? "Factura" : d.tipo === "F2" ? "Factura simplificada" : "Factura rectificativa";
  pdf.setTitle(`${titulo} ${d.numSerie}`);
  pdf.setProducer("Portea Piscinas");
  pdf.setCreator("Portea Piscinas");
  pdf.setCreationDate(d.fechaExpedicion);
  pdf.setModificationDate(d.fechaExpedicion);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage(A4);
  let y = A4[1] - M;

  const escribir = (t: string, o: { x?: number; tam?: number; b?: boolean; color?: ReturnType<typeof rgb>; ancho?: number; derecha?: boolean } = {}) => {
    const tam = o.tam ?? 9.5;
    const f = o.b ? negrita : normal;
    const x = o.x ?? M;
    const ancho = o.ancho ?? A4[0] - M - x;
    for (const l of partir(t, f, tam, ancho)) {
      const xx = o.derecha ? x + ancho - f.widthOfTextAtSize(l, tam) : x;
      page.drawText(l, { x: xx, y: y - tam, size: tam, font: f, color: o.color });
      y -= tam * 1.35;
    }
  };
  const raya = (esp = 6) => {
    y -= esp;
    page.drawLine({ start: { x: M, y }, end: { x: A4[0] - M, y }, thickness: 0.5, color: LINEA });
    y -= esp;
  };

  // QR tributario arriba a la izquierda, 35 mm, con "QR tributario:" encima y "VERI*FACTU" debajo
  const lado = 35 * MM;
  page.drawText("QR tributario:", { x: M, y: y - 8, size: 8, font: normal, color: GRIS });
  if (d.borrador) {
    page.drawRectangle({ x: M, y: y - 12 - lado, width: lado, height: lado, borderColor: LINEA, borderWidth: 1, borderDashArray: [3, 3] });
    for (const [i, t] of ["El QR se", "genera al", "emitir"].entries())
      page.drawText(t, { x: M + 18, y: y - 12 - lado / 2 + 10 - i * 11, size: 8, font: normal, color: GRIS });
  } else {
    const png = await QRCode.toBuffer(d.urlQr, { errorCorrectionLevel: "M", margin: 0, width: 400 });
    const qr = await pdf.embedPng(png);
    page.drawImage(qr, { x: M, y: y - 12 - lado, width: lado, height: lado });
  }
  if (d.verifactu) page.drawText("VERI*FACTU", { x: M, y: y - 24 - lado, size: 9, font: negrita });

  // Emisor a la derecha del QR
  const xEm = M + lado + 25;
  const yIni = y;
  escribir(d.emisor.nombre, { x: xEm, tam: 13, b: true });
  escribir(`NIF ${d.emisor.nif}`, { x: xEm });
  escribir(d.emisor.direccion, { x: xEm, color: GRIS, ancho: 230 });
  if (d.emisor.telefono || d.emisor.email) escribir([d.emisor.telefono, d.emisor.email].filter(Boolean).join(" · "), { x: xEm, color: GRIS });

  // Número y fechas en la esquina derecha
  const yEm = y;
  y = yIni;
  const xNum = A4[0] - M - 170;
  escribir(titulo.toUpperCase(), { x: xNum, tam: 12, b: true, derecha: true, ancho: 170 });
  escribir(`Nº ${d.numSerie}`, { x: xNum, tam: 11, b: true, derecha: true, ancho: 170 });
  escribir(`Fecha: ${fecha(d.fechaExpedicion)}`, { x: xNum, derecha: true, ancho: 170 });
  if (d.fechaOperacion && fecha(d.fechaOperacion) !== fecha(d.fechaExpedicion))
    escribir(`Fecha del servicio: ${fecha(d.fechaOperacion)}`, { x: xNum, derecha: true, ancho: 170 });
  y = Math.min(y, yEm, yIni - lado - (d.verifactu ? 30 : 18));

  if (d.anulada) {
    escribir("ANULADA: factura emitida por error, sin efectos.", { tam: 11, b: true, color: rgb(0.7, 0.1, 0.1) });
  }

  raya();
  escribir("CLIENTE", { tam: 8, b: true, color: GRIS });
  escribir(d.cliente.nombre, { b: true });
  if (d.cliente.nif) escribir(`NIF: ${d.cliente.nif}`);
  if (d.cliente.direccion) escribir(d.cliente.direccion, { color: GRIS });

  if (d.rectificada) {
    raya();
    escribir(`Rectifica la factura ${d.rectificada.numSerie} de ${fecha(d.rectificada.fechaExpedicion)}.`, { b: true });
    if (d.rectificada.motivo) escribir(`Motivo: ${d.rectificada.motivo}`);
    escribir("Rectificación por diferencias: los importes indican la variación respecto a la factura original (art. 15 RD 1619/2012).", { tam: 8, color: GRIS });
  }

  // Tabla de líneas
  raya();
  const cImp = A4[0] - M;
  const cIva = cImp - 80;
  const cPre = cIva - 50;
  const cCan = cPre - 70;
  const anchoConcepto = cCan - M - 50;
  const cabeceraTabla = () => {
    page.drawText("Concepto", { x: M, y: y - 8, size: 8, font: negrita, color: GRIS });
    for (const [t, x] of [["Cantidad", cCan], ["Precio", cPre], ["IVA", cIva], ["Importe", cImp]] as const)
      page.drawText(t, { x: x - negrita.widthOfTextAtSize(t, 8), y: y - 8, size: 8, font: negrita, color: GRIS });
    y -= 14;
  };
  cabeceraTabla();
  for (const l of d.lineas) {
    const lineas = partir(l.concepto, normal, 9, anchoConcepto);
    if (y - lineas.length * 12 < M + 140) {
      page = pdf.addPage(A4);
      y = A4[1] - M;
      escribir(`${titulo} ${d.numSerie} (continuación)`, { tam: 9, color: GRIS });
      y -= 6;
      cabeceraTabla();
    }
    const y0 = y;
    for (const t of lineas) {
      page.drawText(t, { x: M, y: y - 9, size: 9, font: normal });
      y -= 12;
    }
    for (const [t, x] of [[cantidadTxt(l.cantidad), cCan], [euros(l.precio), cPre], [`${l.ivaPct.toLocaleString("es-ES")} %`, cIva], [euros(l.importe), cImp]] as const) {
      const s = texto(t);
      page.drawText(s, { x: x - normal.widthOfTextAtSize(s, 9), y: y0 - 9, size: 9, font: normal });
    }
    y -= 3;
  }
  raya();

  // Totales
  const fila = (etq: string, val: string, b = false) => {
    const s = texto(val);
    const f = b ? negrita : normal;
    const tam = b ? 11 : 9.5;
    page.drawText(texto(etq), { x: cCan - 60, y: y - tam, size: tam, font: f });
    page.drawText(s, { x: cImp - f.widthOfTextAtSize(s, tam), y: y - tam, size: tam, font: f });
    y -= tam * 1.5;
  };
  if (d.tramos.length > 1) {
    for (const t of d.tramos) {
      fila(`Base al ${t.tipo.toLocaleString("es-ES")} %`, euros(t.base));
      fila(`IVA ${t.tipo.toLocaleString("es-ES")} %`, euros(t.cuota));
    }
  } else {
    fila("Base imponible", euros(d.base));
    fila(`IVA ${(d.tramos[0]?.tipo ?? 21).toLocaleString("es-ES")} %`, euros(d.cuota));
  }
  fila("TOTAL", euros(d.total), true);
  if (d.tipo === "F2") {
    y -= 4;
    escribir("IVA incluido. Factura simplificada (art. 4 RD 1619/2012).", { tam: 8.5, color: GRIS });
  }
  if (d.formaPago || d.vencimiento) {
    y -= 4;
    escribir([d.formaPago ? `Forma de pago: ${d.formaPago}` : null, d.vencimiento ? `Vencimiento: ${fecha(d.vencimiento)}` : null].filter(Boolean).join("   ·   "));
  }
  if (d.observaciones) {
    y -= 4;
    escribir(d.observaciones, { color: GRIS });
  }

  const pie = d.borrador
    ? "Vista previa de un borrador: no es una factura. El número, la fecha y el QR se asignan al emitirla."
    : d.verifactu
    ? "Factura verificable en la sede electrónica de la AEAT (VERI*FACTU)."
    : "Registro de facturación conforme al RD 1007/2023.";
  for (const p of pdf.getPages()) {
    p.drawText(texto(pie), { x: M, y: M - 15, size: 7, font: normal, color: GRIS });
    if (d.borrador) {
      const marca = "BORRADOR - SIN VALIDEZ";
      const tam = 40;
      const ancho = negrita.widthOfTextAtSize(marca, tam);
      const ang = Math.PI / 5;
      p.drawText(marca, {
        x: A4[0] / 2 - (ancho / 2) * Math.cos(ang) + (tam / 3) * Math.sin(ang),
        y: A4[1] / 2 - (ancho / 2) * Math.sin(ang) - (tam / 3) * Math.cos(ang),
        size: tam,
        font: negrita,
        color: rgb(0.85, 0.15, 0.15),
        opacity: 0.18,
        rotate: degrees(36),
      });
    }
  }
  return pdf.save();
}

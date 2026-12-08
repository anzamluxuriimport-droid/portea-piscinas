import { createHash } from "node:crypto";

/**
 * Registros de facturación Verifactu (RD 1007/2023 y Orden HAC/1177/2024):
 * huella SHA-256 encadenada, URL del QR y XML de los registros de alta y anulación.
 */

export type Entorno = "pruebas" | "produccion";

/** Desplazamiento de Europe/Madrid en minutos para un instante. */
function offsetMadrid(d: Date) {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Madrid",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(d);
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
  const local = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second"));
  return Math.round((local - Math.floor(d.getTime() / 1000) * 1000) / 60000);
}

/** Fecha en hora de Madrid como dd-mm-aaaa. */
export function fechaAeat(d: Date): string {
  const off = offsetMadrid(d);
  const l = new Date(d.getTime() + off * 60000);
  return `${String(l.getUTCDate()).padStart(2, "0")}-${String(l.getUTCMonth() + 1).padStart(2, "0")}-${l.getUTCFullYear()}`;
}

/** Fecha y hora con huso de Madrid: 2027-01-05T10:20:30+01:00. */
export function fechaHoraHuso(d: Date): string {
  const off = offsetMadrid(d);
  const l = new Date(Math.floor(d.getTime() / 1000) * 1000 + off * 60000).toISOString().slice(0, 19);
  const s = off >= 0 ? "+" : "-";
  const a = Math.abs(off);
  return `${l}${s}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}

function sha256Mayus(s: string) {
  return createHash("sha256").update(s, "utf8").digest("hex").toUpperCase();
}

export type CamposAlta = {
  idEmisor: string;
  numSerie: string;
  fechaExpedicion: string; // dd-mm-aaaa
  tipoFactura: string;
  cuotaTotal: string;
  importeTotal: string;
  huellaAnterior: string; // "" si es el primer registro
  fechaHoraHuso: string;
};

/** Huella de un registro de alta (especificaciones de la AEAT, apartado de registros de alta). */
export function huellaAlta(c: CamposAlta): string {
  const t = (v: string) => v.trim();
  return sha256Mayus(
    `IDEmisorFactura=${t(c.idEmisor)}&NumSerieFactura=${t(c.numSerie)}&FechaExpedicionFactura=${t(c.fechaExpedicion)}` +
      `&TipoFactura=${t(c.tipoFactura)}&CuotaTotal=${t(c.cuotaTotal)}&ImporteTotal=${t(c.importeTotal)}` +
      `&Huella=${t(c.huellaAnterior)}&FechaHoraHusoGenRegistro=${t(c.fechaHoraHuso)}`,
  );
}

export type CamposAnulacion = {
  idEmisor: string;
  numSerie: string;
  fechaExpedicion: string;
  huellaAnterior: string;
  fechaHoraHuso: string;
};

/** Huella de un registro de anulación. */
export function huellaAnulacion(c: CamposAnulacion): string {
  const t = (v: string) => v.trim();
  return sha256Mayus(
    `IDEmisorFacturaAnulada=${t(c.idEmisor)}&NumSerieFacturaAnulada=${t(c.numSerie)}` +
      `&FechaExpedicionFacturaAnulada=${t(c.fechaExpedicion)}&Huella=${t(c.huellaAnterior)}` +
      `&FechaHoraHusoGenRegistro=${t(c.fechaHoraHuso)}`,
  );
}

const HOST_QR: Record<Entorno, string> = {
  pruebas: "https://prewww2.aeat.es",
  produccion: "https://www2.agenciatributaria.gob.es",
};

/** URL del QR tributario. En modo VERI*FACTU la AEAT comprueba que el registro le ha llegado. */
export function urlQr(p: { nif: string; numSerie: string; fecha: string; importe: string; entorno: Entorno }) {
  const q = new URLSearchParams({ nif: p.nif, numserie: p.numSerie, fecha: p.fecha, importe: p.importe });
  return `${HOST_QR[p.entorno]}/wlpl/TIKE-CONT/ValidarQR?${q.toString()}`;
}

export function xmlEsc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

/** Recorta y escapa un texto para un campo XML con longitud máxima. */
function x(s: string, max: number) {
  return xmlEsc(s.trim().slice(0, max));
}

export type SistemaInformatico = {
  nombreRazon: string;
  nif: string;
  nombre: string;
  id: string;
  version: string;
  numeroInstalacion: string;
};

export const NOMBRE_SISTEMA = "Portea Piscinas";
export const VERSION_SISTEMA = "1.0";
export const ID_SISTEMA = "PP";

function xmlSistema(s: SistemaInformatico) {
  return (
    `<sum1:SistemaInformatico>` +
    `<sum1:NombreRazon>${x(s.nombreRazon, 120)}</sum1:NombreRazon>` +
    `<sum1:NIF>${x(s.nif, 9)}</sum1:NIF>` +
    `<sum1:NombreSistemaInformatico>${x(s.nombre, 30)}</sum1:NombreSistemaInformatico>` +
    `<sum1:IdSistemaInformatico>${x(s.id, 2)}</sum1:IdSistemaInformatico>` +
    `<sum1:Version>${x(s.version, 50)}</sum1:Version>` +
    `<sum1:NumeroInstalacion>${x(s.numeroInstalacion, 100)}</sum1:NumeroInstalacion>` +
    `<sum1:TipoUsoPosibleSoloVerifactu>S</sum1:TipoUsoPosibleSoloVerifactu>` +
    `<sum1:TipoUsoPosibleMultiOT>S</sum1:TipoUsoPosibleMultiOT>` +
    `<sum1:IndicadorMultiplesOT>S</sum1:IndicadorMultiplesOT>` +
    `</sum1:SistemaInformatico>`
  );
}

export type RegistroAnterior = { idEmisor: string; numSerie: string; fechaExpedicion: string; huella: string } | null;

function xmlEncadenamiento(a: RegistroAnterior) {
  if (!a) return `<sum1:Encadenamiento><sum1:PrimerRegistro>S</sum1:PrimerRegistro></sum1:Encadenamiento>`;
  return (
    `<sum1:Encadenamiento><sum1:RegistroAnterior>` +
    `<sum1:IDEmisorFactura>${x(a.idEmisor, 9)}</sum1:IDEmisorFactura>` +
    `<sum1:NumSerieFactura>${x(a.numSerie, 60)}</sum1:NumSerieFactura>` +
    `<sum1:FechaExpedicionFactura>${a.fechaExpedicion}</sum1:FechaExpedicionFactura>` +
    `<sum1:Huella>${a.huella}</sum1:Huella>` +
    `</sum1:RegistroAnterior></sum1:Encadenamiento>`
  );
}

export type Destinatario = { nombre: string; nif: string };

function xmlDestinatario(d: Destinatario | null) {
  if (!d) return "";
  return (
    `<sum1:Destinatarios><sum1:IDDestinatario><sum1:NombreRazon>${x(d.nombre, 120)}</sum1:NombreRazon>` +
    `<sum1:NIF>${x(d.nif.toUpperCase().replace(/[\s-]/g, ""), 9)}</sum1:NIF></sum1:IDDestinatario></sum1:Destinatarios>`
  );
}

/** Una línea del desglose de IVA (operación sujeta y no exenta, régimen general). Importes con punto decimal. */
export type TramoIva = { tipo: string; base: string; cuota: string };

function xmlDesglose(tramos: TramoIva[]) {
  return (
    `<sum1:Desglose>` +
    tramos
      .map(
        (t) =>
          `<sum1:DetalleDesglose><sum1:Impuesto>01</sum1:Impuesto><sum1:ClaveRegimen>01</sum1:ClaveRegimen>` +
          `<sum1:CalificacionOperacion>S1</sum1:CalificacionOperacion><sum1:TipoImpositivo>${t.tipo}</sum1:TipoImpositivo>` +
          `<sum1:BaseImponibleOimporteNoSujeto>${t.base}</sum1:BaseImponibleOimporteNoSujeto>` +
          `<sum1:CuotaRepercutida>${t.cuota}</sum1:CuotaRepercutida></sum1:DetalleDesglose>`,
      )
      .join("") +
    `</sum1:Desglose>`
  );
}

export type DatosAlta = {
  emisor: { nombre: string; nif: string };
  numSerie: string;
  fechaExpedicion: string;
  fechaOperacion?: string | null;
  tipoFactura: "F1" | "F2" | "R4";
  rectificada?: { numSerie: string; fechaExpedicion: string } | null;
  descripcion: string;
  destinatario: Destinatario | null;
  tramos: TramoIva[];
  cuota: string;
  total: string;
  anterior: RegistroAnterior;
  fechaHoraHuso: string;
  huella: string;
  sistema: SistemaInformatico;
};

/** XML de un RegistroAlta (esquema SuministroInformacion.xsd). */
export function xmlAlta(d: DatosAlta): string {
  const rect =
    d.tipoFactura === "R4" && d.rectificada
      ? `<sum1:TipoRectificativa>I</sum1:TipoRectificativa><sum1:FacturasRectificadas><sum1:IDFacturaRectificada>` +
        `<sum1:IDEmisorFactura>${x(d.emisor.nif, 9)}</sum1:IDEmisorFactura>` +
        `<sum1:NumSerieFactura>${x(d.rectificada.numSerie, 60)}</sum1:NumSerieFactura>` +
        `<sum1:FechaExpedicionFactura>${d.rectificada.fechaExpedicion}</sum1:FechaExpedicionFactura>` +
        `</sum1:IDFacturaRectificada></sum1:FacturasRectificadas>`
      : "";
  const fechaOp =
    d.fechaOperacion && d.fechaOperacion !== d.fechaExpedicion
      ? `<sum1:FechaOperacion>${d.fechaOperacion}</sum1:FechaOperacion>`
      : "";
  return (
    `<sum1:RegistroAlta>` +
    `<sum1:IDVersion>1.0</sum1:IDVersion>` +
    `<sum1:IDFactura><sum1:IDEmisorFactura>${x(d.emisor.nif, 9)}</sum1:IDEmisorFactura>` +
    `<sum1:NumSerieFactura>${x(d.numSerie, 60)}</sum1:NumSerieFactura>` +
    `<sum1:FechaExpedicionFactura>${d.fechaExpedicion}</sum1:FechaExpedicionFactura></sum1:IDFactura>` +
    `<sum1:NombreRazonEmisor>${x(d.emisor.nombre, 120)}</sum1:NombreRazonEmisor>` +
    `<sum1:TipoFactura>${d.tipoFactura}</sum1:TipoFactura>` +
    rect +
    fechaOp +
    `<sum1:DescripcionOperacion>${x(d.descripcion, 500)}</sum1:DescripcionOperacion>` +
    xmlDestinatario(d.destinatario) +
    xmlDesglose(d.tramos) +
    `<sum1:CuotaTotal>${d.cuota}</sum1:CuotaTotal>` +
    `<sum1:ImporteTotal>${d.total}</sum1:ImporteTotal>` +
    xmlEncadenamiento(d.anterior) +
    xmlSistema(d.sistema) +
    `<sum1:FechaHoraHusoGenRegistro>${d.fechaHoraHuso}</sum1:FechaHoraHusoGenRegistro>` +
    `<sum1:TipoHuella>01</sum1:TipoHuella>` +
    `<sum1:Huella>${d.huella}</sum1:Huella>` +
    `</sum1:RegistroAlta>`
  );
}

export type DatosAnulacion = {
  emisorNif: string;
  numSerie: string;
  fechaExpedicion: string;
  anterior: RegistroAnterior;
  fechaHoraHuso: string;
  huella: string;
  sistema: SistemaInformatico;
};

/** XML de un RegistroAnulacion. */
export function xmlAnulacion(d: DatosAnulacion): string {
  return (
    `<sum1:RegistroAnulacion>` +
    `<sum1:IDVersion>1.0</sum1:IDVersion>` +
    `<sum1:IDFactura><sum1:IDEmisorFacturaAnulada>${x(d.emisorNif, 9)}</sum1:IDEmisorFacturaAnulada>` +
    `<sum1:NumSerieFacturaAnulada>${x(d.numSerie, 60)}</sum1:NumSerieFacturaAnulada>` +
    `<sum1:FechaExpedicionFacturaAnulada>${d.fechaExpedicion}</sum1:FechaExpedicionFacturaAnulada></sum1:IDFactura>` +
    xmlEncadenamiento(d.anterior) +
    xmlSistema(d.sistema) +
    `<sum1:FechaHoraHusoGenRegistro>${d.fechaHoraHuso}</sum1:FechaHoraHusoGenRegistro>` +
    `<sum1:TipoHuella>01</sum1:TipoHuella>` +
    `<sum1:Huella>${d.huella}</sum1:Huella>` +
    `</sum1:RegistroAnulacion>`
  );
}

const NS_LR =
  "https://www2.agenciatributaria.gob.es/static_files/common/internet/dep/aplicaciones/es/aeat/tike/cont/ws/SuministroLR.xsd";
const NS_INFO =
  "https://www2.agenciatributaria.gob.es/static_files/common/internet/dep/aplicaciones/es/aeat/tike/cont/ws/SuministroInformacion.xsd";

/** Sobre SOAP con hasta 1.000 registros, en el orden de la cadena. */
export function sobreSoap(obligado: { nombre: string; nif: string }, registros: string[]): string {
  return (
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:sum="${NS_LR}" xmlns:sum1="${NS_INFO}">` +
    `<soapenv:Header/><soapenv:Body><sum:RegFactuSistemaFacturacion>` +
    `<sum:Cabecera><sum1:ObligadoEmision><sum1:NombreRazon>${x(obligado.nombre, 120)}</sum1:NombreRazon>` +
    `<sum1:NIF>${x(obligado.nif, 9)}</sum1:NIF></sum1:ObligadoEmision></sum:Cabecera>` +
    registros.map((r) => `<sum:RegistroFactura>${r}</sum:RegistroFactura>`).join("") +
    `</sum:RegFactuSistemaFacturacion></soapenv:Body></soapenv:Envelope>`
  );
}

export type LineaRespuesta = {
  numSerie: string;
  anulacion: boolean;
  estado: "Correcto" | "AceptadoConErrores" | "Incorrecto";
  codigoError?: string;
  descripcionError?: string;
};

export type Respuesta = {
  csv?: string;
  estadoEnvio?: string;
  tiempoEsperaSeg?: number;
  lineas: LineaRespuesta[];
  fault?: string;
};

function etiqueta(xml: string, nombre: string): string | undefined {
  const m = new RegExp(`<(?:[A-Za-z0-9_]+:)?${nombre}>([\\s\\S]*?)</(?:[A-Za-z0-9_]+:)?${nombre}>`).exec(xml);
  return m?.[1]?.trim();
}

/** Lee la respuesta de la AEAT (sin dependencias de XML: los campos son simples). */
export function leerRespuesta(xml: string): Respuesta {
  const fault = etiqueta(xml, "faultstring");
  const lineas: LineaRespuesta[] = [];
  const re = /<(?:[A-Za-z0-9_]+:)?RespuestaLinea>([\s\S]*?)<\/(?:[A-Za-z0-9_]+:)?RespuestaLinea>/g;
  for (let m = re.exec(xml); m; m = re.exec(xml)) {
    const l = m[1];
    lineas.push({
      numSerie: etiqueta(l, "NumSerieFactura") ?? "",
      anulacion: etiqueta(l, "TipoOperacion") === "Anulacion",
      estado: (etiqueta(l, "EstadoRegistro") ?? "Incorrecto") as LineaRespuesta["estado"],
      codigoError: etiqueta(l, "CodigoErrorRegistro"),
      descripcionError: etiqueta(l, "DescripcionErrorRegistro"),
    });
  }
  const espera = etiqueta(xml, "TiempoEsperaEnvio");
  return {
    csv: etiqueta(xml, "CSV"),
    estadoEnvio: etiqueta(xml, "EstadoEnvio"),
    tiempoEsperaSeg: espera ? Number(espera) : undefined,
    lineas,
    fault,
  };
}

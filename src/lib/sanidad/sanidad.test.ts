import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { problemaIncidencia, tipoRD, sinDatosDeLaPiscina, type DatosIncidencia } from "./normativa";
import { causasCierre, comunicadoCierrePdf, notificacionIncidenciaPdf, type DatosComunes } from "./pdf";

const comunes: DatosComunes = {
  empresa: { razonSocial: "Piscines Costa Brava SL", nif: "B17000001", direccion: "Carrer Major 1, 17230 Palamós", telefono: "972000000", email: "hola@example.com" },
  titular: { nombre: "Comunitat Les Dunes", nif: "H17000002", direccion: "Platja d'Aro", telefono: "600000000" },
  piscina: {
    nombre: "Les Dunes grande",
    direccion: "Av. del Mar 5, 17250 Platja d'Aro",
    municipio: "Castell-Platja d'Aro",
    provincia: "Girona",
    comunidad: "Cataluña",
    tipo: "COMUNITARIA",
    tipoTexto: "Comunitaria",
    ubicacion: "EXTERIOR",
    climatizada: false,
  },
  generado: new Date("2026-07-15T10:00:00Z"),
};

const control = {
  fecha: new Date("2026-07-15T07:30:00Z"),
  tecnico: "Laia Costa",
  tratamiento: "CLORO" as const,
  valores: { cloroLibre: 0, cloroCombinado: 0.4, ph: 9.4, turbidez: 2, isocianurico: 40 },
  transparente: false,
  medidasCorrectoras: "Cloración de choque y filtración continua; nueva medición a las 18:00 — pH corregido con minorador ≤ 7,6",
  observaciones: null,
};

const incidencia: DatosIncidencia = { tipo: "AHOGAMIENTO", otraDescripcion: null, fecha: new Date("2026-07-14T15:00:00Z"), afectados: 1, sexo: "HOMBRE", edad: "8", accion: "CIERRE_TEMPORAL" };

describe("normativa", () => {
  it("traduce el tipo de piscina al del RD 742/2013", () => {
    expect([tipoRD("PUBLICA"), tipoRD("HOTEL"), tipoRD("COMUNITARIA"), tipoRD("PRIVADA")]).toEqual(["1", "2", "3A", "3B"]);
    expect(sinDatosDeLaPiscina("PRIVADA")).toBe(true);
    expect(sinDatosDeLaPiscina("HOTEL")).toBe(false);
  });
  it("valida la incidencia", () => {
    const ahora = new Date("2026-07-15T10:00:00Z");
    expect(problemaIncidencia(incidencia, ahora)).toBeNull();
    expect(problemaIncidencia({ ...incidencia, fecha: null }, ahora)).toMatch(/fecha/);
    expect(problemaIncidencia({ ...incidencia, fecha: new Date("2026-07-16T10:00:00Z") }, ahora)).toMatch(/futura/);
    expect(problemaIncidencia({ ...incidencia, tipo: "OTRA" }, ahora)).toMatch(/tipo/);
    expect(problemaIncidencia({ ...incidencia, afectados: 0 }, ahora)).toMatch(/afectados/);
    expect(problemaIncidencia({ ...incidencia, edad: "niño" }, ahora)).toMatch(/edad/);
  });
});

describe("documentos para Sanidad", () => {
  it("lista las causas del cierre", () => {
    expect(causasCierre(control, false)).toEqual(["Cloro libre residual: 0,0 mg/L", "pH: 9,4", "Transparencia: no se ve bien el desagüe de fondo"]);
  });
  it("genera el comunicado de cierre con el aviso a los usuarios", async () => {
    const doc = await PDFDocument.load(await comunicadoCierrePdf({ ...comunes, control }));
    expect(doc.getPageCount()).toBe(2);
  });
  it("genera el comunicado aunque no haya medidas correctoras ni comunidad", async () => {
    const b = await comunicadoCierrePdf({ ...comunes, piscina: { ...comunes.piscina, comunidad: null }, control: { ...control, medidasCorrectoras: null } });
    expect(new TextDecoder().decode(b.slice(0, 5))).toBe("%PDF-");
  });
  it("genera la notificación del anexo V, también de una piscina de vivienda", async () => {
    const datos = { ...incidencia, fecha: incidencia.fecha!, afectados: 1, descripcion: "Un niño tragó agua en la zona profunda; lo sacó el socorrista.", medidas: null, notificadaEn: null };
    const a = await notificacionIncidenciaPdf({ ...comunes, incidencia: datos });
    const b = await notificacionIncidenciaPdf({ ...comunes, piscina: { ...comunes.piscina, tipo: "PRIVADA", tipoTexto: "Privada (vivienda)" }, incidencia: { ...datos, tipo: "OTRA", otraDescripcion: "Caída en la escalera", notificadaEn: new Date() } });
    for (const x of [a, b]) expect((await PDFDocument.load(x)).getPageCount()).toBeGreaterThanOrEqual(1);
  });
});

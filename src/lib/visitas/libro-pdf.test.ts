import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { libroRegistroPdf, texto, type DatosLibro } from "./libro-pdf";

const base: DatosLibro = {
  empresa: { razonSocial: "Piscines Costa Brava SL", nif: "B17000001", direccion: "Carrer Major 1, 17230 Palamós" },
  titular: { nombre: "Comunitat Les Dunes", nif: "H17000002", direccion: "Platja d'Aro" },
  piscina: { nombre: "Les Dunes grande", direccion: "Av. del Mar 5, Platja d'Aro", tipo: "Comunitaria", ubicacion: "EXTERIOR", climatizada: false, volumenM3: 320, tratamiento: "CLORO" },
  desde: new Date("2026-06-01T00:00:00Z"),
  hasta: new Date("2026-08-31T00:00:00Z"),
  generado: new Date("2026-09-01T08:00:00Z"),
  visitas: [],
};

describe("libro de registro", () => {
  it("genera un PDF aunque no haya controles", async () => {
    const b = await libroRegistroPdf(base);
    expect(new TextDecoder().decode(b.slice(0, 5))).toBe("%PDF-");
  });
  it("pasa de página con muchos controles, incluidos anulados y textos largos", async () => {
    const visitas = Array.from({ length: 90 }, (_, i) => ({
      fecha: new Date(Date.UTC(2026, 5, 1 + i, 7, 30)),
      tecnico: "Laia Costa",
      valores: { cloroLibre: i % 7 === 0 ? 0.2 : 1.2, cloroCombinado: 0.3, ph: i % 11 === 0 ? 9.3 : 7.4, temperatura: 27, turbidez: 1, isocianurico: 40 },
      transparente: i % 13 !== 0,
      medidasCorrectoras: i % 7 === 0 ? "Añadido cloro granulado y filtración 8 h — se repite medición por la tarde ≥ 0,5" : null,
      observaciones: i % 5 === 0 ? "Hojas en el fondo" : null,
      cierre: i % 11 === 0,
      anulada: i === 3 ? { en: new Date("2026-06-05T10:00:00Z"), motivo: "pH mal anotado" } : null,
    }));
    const b = await libroRegistroPdf({ ...base, visitas });
    const doc = await PDFDocument.load(b);
    expect(doc.getPageCount()).toBeGreaterThan(2);
  });
  it("quita caracteres que no admite la fuente", () => {
    expect(texto("≤ 0,6 – ok ✓")).toBe("<= 0,6 - ok ?");
  });
});

import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {}, dbGlobal: {} }));
vi.mock("@/lib/empresa/contexto", () => ({ empresaActual: async () => 1 }));
vi.mock("@/lib/storage", () => ({ guardar: async () => undefined, leer: async () => new Uint8Array() }));
const { problemasParaEmitir } = await import("./facturas");

const empresa = { razonSocial: "Piscines SL", nif: "B17000006", direccion: "C/ Major 1", codigoPostal: "17230", municipio: "Palamós", provincia: "Girona", telefono: null, email: null };

describe("tipo de factura al emitir", () => {
  it("con NIF del cliente: factura completa", () => {
    expect(problemasParaEmitir({ tipo: "F1", lineas: [1], total: 90000 }, { nif: "B17123456", direccion: "x" }, empresa)).toEqual({ tipo: "F1", problemas: [] });
  });
  it("particular sin NIF hasta 400 €: simplificada", () => {
    expect(problemasParaEmitir({ tipo: "F1", lineas: [1], total: 40000 }, { nif: null, direccion: null }, empresa).tipo).toBe("F2");
  });
  it("sin NIF y más de 400 €: pide el NIF", () => {
    expect(problemasParaEmitir({ tipo: "F1", lineas: [1], total: 40001 }, { nif: null, direccion: null }, empresa).problemas[0]).toContain("400");
  });
  it("NIF del cliente mal escrito", () => {
    expect(problemasParaEmitir({ tipo: "F1", lineas: [1], total: 100 }, { nif: "12345678A", direccion: "x" }, empresa).problemas).toContain("El NIF del cliente no es válido");
  });
  it("empresa sin datos", () => {
    expect(problemasParaEmitir({ tipo: "F1", lineas: [1], total: 100 }, { nif: null, direccion: null }, null).problemas[0]).toContain("datos de tu empresa");
  });
});

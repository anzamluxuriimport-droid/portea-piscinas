import { describe, expect, it } from "vitest";
import { aplicarEmpresa, enlacesEn, ErrorEmpresa, MODELOS_COMUNES, MODELOS_EMPRESA, MODELOS_HIJOS } from "./alcance";
import { readFileSync } from "node:fs";
import path from "node:path";

const E = 7;

describe("separación por empresa", () => {
  it("todas las tablas del esquema tienen su regla (empresa, hija o común)", () => {
    const esquema = readFileSync(path.resolve(__dirname, "../../../prisma/schema.prisma"), "utf8");
    const modelos = [...esquema.matchAll(/^model (\w+) \{/gm)].map((m) => m[1]);
    const sinRegla = modelos.filter((m) => m !== "Empresa" && !MODELOS_EMPRESA.has(m) && !MODELOS_HIJOS[m] && !MODELOS_COMUNES.has(m));
    expect(sinRegla).toEqual([]);
    // y las tablas de empresa tienen de verdad la columna
    for (const m of MODELOS_EMPRESA) {
      const cuerpo = esquema.slice(esquema.indexOf(`model ${m} {`)).split("\n}")[0];
      expect(cuerpo, m).toMatch(/empresaId\s+Int/);
    }
  });

  it("añade la empresa a los filtros", () => {
    expect(aplicarEmpresa({ model: "Cliente", operation: "findMany", args: { where: { activo: true } } }, E).args.where).toEqual({ activo: true, empresaId: E });
    expect(aplicarEmpresa({ model: "Piscina", operation: "findUnique", args: { where: { id: "p1" } } }, E).args.where).toEqual({ id: "p1", empresaId: E });
    expect(aplicarEmpresa({ model: "ParadaRuta", operation: "count", args: {} }, E).args.where).toEqual({ empresaId: E });
    expect(aplicarEmpresa({ model: "Tecnico", operation: "deleteMany", args: { where: { id: "t" } } }, E).args.where).toEqual({ id: "t", empresaId: E });
  });

  it("rechaza pedir o cambiar datos de otra empresa", () => {
    expect(() => aplicarEmpresa({ model: "Cliente", operation: "findMany", args: { where: { empresaId: 2 } } }, E)).toThrow(ErrorEmpresa);
    expect(() =>
      aplicarEmpresa({ model: "ParadaRuta", operation: "upsert", args: { where: { id: "x" }, create: { empresaId: 2 }, update: {} } }, E),
    ).toThrow(ErrorEmpresa);
    expect(() => aplicarEmpresa({ model: "Piscina", operation: "update", args: { where: { id: "p" }, data: { empresaId: 2 } } }, E)).toThrow(ErrorEmpresa);
    expect(() => aplicarEmpresa({ model: "Empresa", operation: "findUnique", args: { where: { id: 1 } } }, E)).toThrow(ErrorEmpresa);
    expect(() => aplicarEmpresa({ model: "Empresa", operation: "create", args: { data: {} } }, E)).toThrow(ErrorEmpresa);
  });

  it("pone la empresa en las altas, también en altas de varias filas", () => {
    expect(aplicarEmpresa({ model: "Cliente", operation: "create", args: { data: { nombre: "X" } } }, E).args.data).toEqual({ nombre: "X", empresaId: E });
    expect(aplicarEmpresa({ model: "ParadaRuta", operation: "createMany", args: { data: [{ orden: 1 }, { orden: 2 }] } }, E).args.data).toEqual([
      { orden: 1, empresaId: E },
      { orden: 2, empresaId: E },
    ]);
  });

  it("encuentra los enlaces a comprobar (cliente, piscina, técnico)", () => {
    const e = enlacesEn({ clienteId: "c1", paradas: { create: [{ tecnicoId: "t1", diaSemana: 1 }, { tecnicoId: "t2", diaSemana: 4 }] } });
    expect(Object.fromEntries(Object.entries(e).map(([k, v]) => [k, [...v].sort()]))).toEqual({ Cliente: ["c1"], Tecnico: ["t1", "t2"] });
    const alta = aplicarEmpresa({ model: "ParadaRuta", operation: "create", args: { data: { piscinaId: "p9", tecnicoId: "t1", diaSemana: 2 } } }, E);
    expect([...alta.enlaces.Piscina]).toEqual(["p9"]);
    expect([...alta.enlaces.Tecnico]).toEqual(["t1"]);
  });

  it("la empresa de la sesión solo se lee y cambia a sí misma", () => {
    expect(aplicarEmpresa({ model: "Empresa", operation: "update", args: { where: {}, data: { telefono: "1" } } }, E).args.where).toEqual({ id: E });
  });
});

import { describe, expect, it } from "vitest";
import { buscarCodigoPostal, normalizarCp } from "./codigos-postales";
import { comunidadDe, provinciaDeCp } from "./espana";

describe("códigos postales de España", () => {
  it("un código con una sola población", () => {
    expect(buscarCodigoPostal("08901")).toEqual([{ municipio: "L'Hospitalet de Llobregat", provincia: "Barcelona", comunidad: "Cataluña" }]);
    expect(buscarCodigoPostal("25001")[0]).toMatchObject({ municipio: "Lleida", comunidad: "Cataluña" });
    expect(buscarCodigoPostal("28001")[0]).toMatchObject({ municipio: "Madrid", provincia: "Madrid", comunidad: "Comunidad de Madrid" });
  });

  it("un código con varias poblaciones las devuelve todas", () => {
    const l = buscarCodigoPostal("07800").map((p) => p.municipio);
    expect(l).toEqual(expect.arrayContaining(["Eivissa", "Sant Antoni de Portmany"]));
  });

  it("la provincia sale del municipio aunque el código empiece por otra", () => {
    const l = buscarCodigoPostal("01427");
    expect(l.map((p) => p.provincia)).toEqual(expect.arrayContaining(["Álava", "Burgos"]));
  });

  it("repone el cero inicial y descarta lo que no es un código", () => {
    expect(normalizarCp(" 8001")).toBe("08001");
    expect(buscarCodigoPostal("8001")[0]?.municipio).toBe("Barcelona");
    expect(buscarCodigoPostal("75001")).toEqual([]); // París
    expect(buscarCodigoPostal("abc")).toEqual([]);
  });

  it("comunidad autónoma por provincia escrita o por código postal", () => {
    expect(comunidadDe("Girona")).toBe("Cataluña");
    expect(comunidadDe("Gerona")).toBe("Cataluña");
    expect(comunidadDe("Valencia/València")).toBe("Comunitat Valenciana");
    expect(comunidadDe("", "43001")).toBe("Cataluña");
    expect(comunidadDe("Ile-de-France", "75001")).toBeNull();
    expect(provinciaDeCp("17001")).toBe("Girona");
  });
});

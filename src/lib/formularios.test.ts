import { describe, expect, it } from "vitest";
import { aInputMadrid, fechaMadrid, nifValido, num } from "./formularios";

describe("formularios", () => {
  it("convierte hora de Madrid en invierno y verano", () => {
    expect(fechaMadrid("2026-12-01T08:00")!.toISOString()).toBe("2026-12-01T07:00:00.000Z");
    expect(fechaMadrid("2026-07-01T08:00")!.toISOString()).toBe("2026-07-01T06:00:00.000Z");
    expect(aInputMadrid(new Date("2026-12-01T07:00:00Z"))).toBe("2026-12-01T08:00");
  });
  it("valida NIF, NIE y CIF", () => {
    expect(nifValido("00000000T")).toBe(true);
    expect(nifValido("00000000A")).toBe(false);
    expect(nifValido("X0000000T")).toBe(true);
    expect(nifValido("B12345678")).toBe(true);
  });
  it("lee números con formato español", () => {
    const fd = new FormData();
    fd.set("p", "18.500,5");
    expect(num(fd, "p")).toBe(18500.5);
  });
});

import { ibanValido } from "./formularios";
describe("IBAN", () => {
  it("comprueba el dígito de control", () => {
    expect(ibanValido("ES91 2100 0418 4502 0005 1332")).toBe(true);
    expect(ibanValido("ES91 2100 0418 4502 0005 1333")).toBe(false);
    expect(ibanValido("ES12")).toBe(false);
  });
});

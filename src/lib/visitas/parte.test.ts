import { describe, expect, it } from "vitest";
import { leerMedida, medidaFueraDeLimites } from "./parte";

describe("leerMedida", () => {
  it("acepta coma y punto decimales", () => {
    expect(leerMedida("7,4")).toBe(7.4);
    expect(leerMedida(" 0.8 ")).toBe(0.8);
  });
  it("vacío es null y texto no numérico es NaN", () => {
    expect(leerMedida("")).toBeNull();
    expect(leerMedida(null)).toBeNull();
    expect(leerMedida("7,4,1")).toBeNaN();
    expect(leerMedida("abc")).toBeNaN();
  });
  it("detecta errores de tecleo", () => {
    expect(medidaFueraDeLimites("ph", 74)).toBe(true);
    expect(medidaFueraDeLimites("ph", 7.4)).toBe(false);
  });
});

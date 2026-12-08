import { describe, expect, it } from "vitest";
import { enlaceWhatsApp, textoAviso } from "./aviso";

describe("aviso al propietario", () => {
  const base = { contacto: "Joan Puig", piscina: "Casa Puig", fecha: new Date("2026-07-14T08:00:00Z"), empresa: "Piscines Costa Brava SL", url: "https://x/v/abc", fueraDeRango: false, cierre: false };
  it("saluda por el nombre e incluye el enlace", () => {
    const t = textoAviso(base);
    expect(t).toContain("Hola, Joan.");
    expect(t).toContain("martes, 14 de julio");
    expect(t).toContain("https://x/v/abc");
    expect(t).toContain("buen estado");
  });
  it("avisa de no bañarse si hay cierre", () => {
    expect(textoAviso({ ...base, cierre: true, fueraDeRango: true })).toContain("mejor no usar la piscina");
  });
  it("codifica el texto para WhatsApp", () => {
    expect(enlaceWhatsApp("34600111222", "a b&c")).toBe("https://wa.me/34600111222?text=a%20b%26c");
  });
});

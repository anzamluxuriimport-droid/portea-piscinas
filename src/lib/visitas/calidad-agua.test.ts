import { describe, expect, it } from "vitest";
import { estadoMedida, evaluar, medidasPara, rangoTexto } from "./calidad-agua";

describe("calidad del agua (RD 742/2013, anexo I)", () => {
  it("cloro libre: 0,5–2 correcto; ausente o > 5, cierre", () => {
    expect(estadoMedida("cloroLibre", 1.2)).toBe("ok");
    expect(estadoMedida("cloroLibre", 0.3)).toBe("fuera");
    expect(estadoMedida("cloroLibre", 2.5)).toBe("fuera");
    expect(estadoMedida("cloroLibre", 0)).toBe("cierre");
    expect(estadoMedida("cloroLibre", 5.5)).toBe("cierre");
  });
  it("pH 7,2–8; < 6 o > 9 cierre", () => {
    expect(estadoMedida("ph", 7.4)).toBe("ok");
    expect(estadoMedida("ph", 8.2)).toBe("fuera");
    expect(estadoMedida("ph", 5.9)).toBe("cierre");
    expect(estadoMedida("ph", 9.1)).toBe("cierre");
  });
  it("temperatura solo cuenta en climatizadas", () => {
    expect(estadoMedida("temperatura", 33)).toBe("ok");
    expect(estadoMedida("temperatura", 33, { climatizada: true })).toBe("fuera");
    expect(estadoMedida("temperatura", 41, { climatizada: true })).toBe("cierre");
  });
  it("evalúa el parte entero, con transparencia", () => {
    const a = evaluar({ cloroLibre: 1, ph: 8.4, cloroCombinado: 3.5, transparente: false });
    expect(a.map((x) => [x.clave, x.estado])).toEqual([["cloroCombinado", "cierre"], ["ph", "fuera"], ["transparencia", "cierre"]]);
    expect(a[1].texto).toContain("7,2–8,0");
  });
  it("medidas según el tratamiento", () => {
    expect(medidasPara("SAL", false)).toContain("sal");
    expect(medidasPara("BROMO", false)).not.toContain("cloroLibre");
    expect(medidasPara("CLORO", true)).toContain("humedadAire");
    expect(rangoTexto("cloroCombinado")).toBe("≤ 0,6 mg/L");
  });
});

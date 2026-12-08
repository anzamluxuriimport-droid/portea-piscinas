import { describe, expect, it } from "vitest";
import { acceso, excesoPlan, finPrueba, planPara, puedeUsar } from "./suscripcion";

const ahora = new Date("2027-03-01T10:00:00Z");
const DIA = 86_400_000;

describe("suscripción", () => {
  it("30 días de prueba desde el alta", () => {
    const a = acceso({ pruebaHasta: finPrueba(ahora), suscripcion: "SIN", pagadoHasta: null }, ahora);
    expect(a).toMatchObject({ tipo: "prueba", dias: 30 });
    expect(puedeUsar(a)).toBe(true);
  });

  it("acabada la prueba sin pagar, caduca (los datos se guardan)", () => {
    const a = acceso({ pruebaHasta: new Date(ahora.getTime() - DIA), suscripcion: "SIN", pagadoHasta: null }, ahora);
    expect(a).toEqual({ tipo: "caducada", motivo: "prueba-terminada" });
    expect(puedeUsar(a)).toBe(false);
  });

  it("sin fecha de prueba ni suscripción: sin límite (empresa propia)", () => {
    expect(acceso({ pruebaHasta: null, suscripcion: "SIN", pagadoHasta: null }, ahora)).toEqual({ tipo: "libre" });
  });

  it("impago: 7 días de margen", () => {
    const pagadoHasta = new Date(ahora.getTime() - 3 * DIA);
    expect(acceso({ pruebaHasta: null, suscripcion: "IMPAGADA", pagadoHasta }, ahora).tipo).toBe("impagada");
    expect(acceso({ pruebaHasta: null, suscripcion: "IMPAGADA", pagadoHasta: new Date(ahora.getTime() - 8 * DIA) }, ahora).tipo).toBe("caducada");
  });

  it("baja: sigue hasta el final del periodo pagado", () => {
    expect(acceso({ pruebaHasta: null, suscripcion: "CANCELADA", pagadoHasta: new Date(ahora.getTime() + DIA) }, ahora).tipo).toBe("activa");
    expect(acceso({ pruebaHasta: null, suscripcion: "CANCELADA", pagadoHasta: new Date(ahora.getTime() - DIA) }, ahora).tipo).toBe("caducada");
  });

  it("plan según técnicos y piscinas", () => {
    expect(planPara(1, 60)).toBe("AUTONOMO");
    expect(planPara(1, 61)).toBe("EQUIPO");
    expect(planPara(5, 300)).toBe("EQUIPO");
    expect(planPara(6, 10)).toBeNull();
    expect(excesoPlan("AUTONOMO", 2, 70)).toContain("2 técnicos");
    expect(excesoPlan("EQUIPO", 5, 500)).toBeNull();
  });
});

import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));
const { hayQueReponer, verCantidad } = await import("./existencias");

describe("hayQueReponer", () => {
  it("avisa al llegar al mínimo", () => {
    expect(hayQueReponer(5, 5)).toBe(true);
    expect(hayQueReponer(5.5, 5)).toBe(false);
  });
  it("sin mínimo, avisa solo si no queda", () => {
    expect(hayQueReponer(0, null)).toBe(true);
    expect(hayQueReponer(-2, null)).toBe(true);
    expect(hayQueReponer(1, null)).toBe(false);
  });
  it("muestra decimales en español", () => {
    expect(verCantidad(12.5)).toBe("12,5");
  });
});

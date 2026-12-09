import { afterEach, describe, expect, it, vi } from "vitest";
import { claveValida, guardar, leer } from "./storage";

describe("almacenamiento", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("solo acepta rutas seguras", () => {
    expect(claveValida("deca/2026/2026-000001-v1-abcd1234.pdf")).toBe(true);
    expect(claveValida("../etc/passwd")).toBe(false);
    expect(claveValida("deca/../../x.pdf")).toBe(false);
    expect(claveValida("/deca/x.pdf")).toBe(false);
  });

  it("sube y lee de Supabase Storage sin sobrescribir", async () => {
    vi.stubEnv("SUPABASE_URL", "https://abc.supabase.co/");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "clave");
    const llamadas: [string, RequestInit | undefined][] = [];
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      llamadas.push([url, init]);
      return new Response(init?.method === "POST" ? "{}" : new Uint8Array([1, 2, 3]), { status: 200 });
    });
    await guardar("visitas/2026/a.jpg", new Uint8Array([1, 2, 3]));
    expect(llamadas[0][0]).toBe("https://abc.supabase.co/storage/v1/bucket");
    expect(llamadas[1][0]).toBe("https://abc.supabase.co/storage/v1/object/piscinas/visitas/2026/a.jpg");
    expect((llamadas[1][1]!.headers as Record<string, string>)["x-upsert"]).toBe("false");
    expect(Array.from(await leer("visitas/2026/a.jpg"))).toEqual([1, 2, 3]);
  });

  it("avisa si Supabase rechaza la subida", async () => {
    vi.stubEnv("SUPABASE_URL", "https://abc.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "clave");
    vi.stubGlobal("fetch", async () => new Response("Duplicate", { status: 409 }));
    await expect(guardar("visitas/2026/a.jpg", new Uint8Array([1]))).rejects.toThrow(/409/);
  });
});

import { describe, expect, it } from "vitest";
import { diaSemanaMadrid, distanciaKm, enlaceWaze, enlacesGoogleMaps, kmRecorrido, leerCoordenadas, ordenarPorCercania } from "./rutas";
import { llevaLibroRegistro, telefonoWhatsApp } from "./piscinas";

const girona = { lat: 41.9794, lng: 2.8214 };
const figueres = { lat: 42.2667, lng: 2.9611 };
const palamos = { lat: 41.8463, lng: 3.1294 };
const platjaDaro = { lat: 41.8172, lng: 3.0667 };
const lloret = { lat: 41.6996, lng: 2.8466 };

describe("rutas", () => {
  it("distancia en línea recta", () => {
    expect(distanciaKm(girona, figueres)).toBeGreaterThan(32);
    expect(distanciaKm(girona, figueres)).toBeLessThan(34);
  });

  it("ordena por cercanía desde la base y deja al final las piscinas sin situar", () => {
    const p = (nombre: string, c: { lat: number; lng: number } | null) => ({ nombre, lat: c?.lat ?? null, lng: c?.lng ?? null });
    const paradas = [p("Figueres", figueres), p("Sin mapa", null), p("Lloret", lloret), p("Palamós", palamos), p("Platja d'Aro", platjaDaro)];
    const orden = ordenarPorCercania(paradas, girona).map((x) => x.nombre);
    expect(orden[orden.length - 1]).toBe("Sin mapa");
    // la costa seguida (Lloret, Platja d'Aro, Palamós o al revés), sin saltos de ida y vuelta a Figueres
    const costa = orden.slice(0, 4).filter((n) => n !== "Figueres");
    expect(["Lloret,Platja d'Aro,Palamós", "Palamós,Platja d'Aro,Lloret"]).toContain(costa.join(","));
    const antes = kmRecorrido([figueres, lloret, palamos, platjaDaro], girona);
    const despues = kmRecorrido(ordenarPorCercania(paradas, girona).filter((x) => x.lat != null) as { lat: number; lng: number }[], girona);
    expect(despues).toBeLessThan(antes);
  });

  it("enlaces de Google Maps por tramos de 10 paradas", () => {
    const paradas = Array.from({ length: 12 }, (_, i) => ({ direccion: `Calle ${i + 1}`, codigoPostal: "17250", municipio: "Platja d'Aro" }));
    const enlaces = enlacesGoogleMaps(paradas);
    expect(enlaces).toHaveLength(2);
    const segundo = new URL(enlaces[1]).searchParams;
    expect(segundo.get("origin")).toContain("Calle 10");
    expect(segundo.get("destination")).toContain("Calle 12");
    expect(segundo.get("waypoints")).toContain("Calle 11");
  });

  it("Waze con coordenadas si las hay", () => {
    expect(enlaceWaze({ direccion: "x", codigoPostal: "17250", municipio: "y", lat: 41.8, lng: 3.06 })).toContain("ll=41.8%2C3.06");
  });

  it("lee coordenadas pegadas o de un enlace de Google Maps", () => {
    expect(leerCoordenadas("41.8172, 3.0667")).toEqual({ lat: 41.8172, lng: 3.0667 });
    expect(leerCoordenadas("https://www.google.com/maps/place/x/@41.8172,3.0667,17z")).toEqual({ lat: 41.8172, lng: 3.0667 });
    expect(leerCoordenadas("48.85, 2.35")).toBeNull(); // París
    expect(leerCoordenadas("hola")).toBeNull();
  });

  it("día de la semana en hora de Madrid", () => {
    expect(diaSemanaMadrid(new Date("2026-12-07T10:00:00Z"))).toBe(1); // lunes
    expect(diaSemanaMadrid(new Date("2026-12-13T23:30:00Z"))).toBe(1); // domingo 23:30 UTC = lunes 00:30 en Madrid
  });
});

describe("piscinas", () => {
  it("libro de registro: comunitarias, hoteles y públicas sí; privadas no", () => {
    expect(llevaLibroRegistro("PRIVADA")).toBe(false);
    expect(llevaLibroRegistro("COMUNITARIA")).toBe(true);
    expect(llevaLibroRegistro("HOTEL")).toBe(true);
  });

  it("teléfono para WhatsApp", () => {
    expect(telefonoWhatsApp("612 34 56 78")).toBe("34612345678");
    expect(telefonoWhatsApp("+33 6 12 34 56 78")).toBe("33612345678");
    expect(telefonoWhatsApp("123")).toBeNull();
  });
});

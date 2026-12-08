import "server-only";
import { claveMapas } from "@/lib/config";
import { enEspana, type Punto } from "@/lib/rutas";

/**
 * Sitúa una dirección española en el mapa (latitud y longitud) para dibujar las rutas y ordenarlas.
 * Con OPENROUTESERVICE_API_KEY (la misma clave gratuita que usa Portea) se usa openrouteservice;
 * sin clave, Nominatim de OpenStreetMap (gratis, máximo una consulta por segundo: aquí solo se usa al guardar una piscina).
 * Si no se encuentra, devuelve null y la piscina se puede situar a mano pegando las coordenadas.
 */
export type DireccionPostal = { direccion: string; codigoPostal: string; municipio: string; provincia?: string | null };

const ORS = (process.env.OPENROUTESERVICE_URL || "https://api.heigit.org").replace(/\/$/, "");

async function conORS(d: DireccionPostal, clave: string): Promise<Punto | null> {
  const q = new URLSearchParams({ api_key: clave, size: "1", country: "ES", address: d.direccion, postalcode: d.codigoPostal, locality: d.municipio });
  const r = await fetch(`${ORS}/pelias/v1/search/structured?${q}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) return null;
  const j = (await r.json()) as { features?: { geometry?: { coordinates?: number[] } }[] };
  const c = j.features?.[0]?.geometry?.coordinates;
  return c && c.length >= 2 ? { lat: c[1], lng: c[0] } : null;
}

async function conNominatim(d: DireccionPostal): Promise<Punto | null> {
  const q = new URLSearchParams({ format: "jsonv2", limit: "1", countrycodes: "es", postalcode: d.codigoPostal, city: d.municipio });
  if (d.direccion.trim()) q.set("street", d.direccion.trim());
  if (d.provincia) q.set("county", d.provincia);
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${q}`, {
    headers: { Accept: "application/json", "User-Agent": "PorteaPiscinas/1.0 (piscinas.portealabs.com)", "Accept-Language": "es" },
    signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { lat?: string; lon?: string }[];
  return j[0]?.lat ? { lat: Number(j[0].lat), lng: Number(j[0].lon) } : null;
}

export async function localizarDireccion(d: DireccionPostal): Promise<Punto | null> {
  if (process.env.MAPAS_DESACTIVADOS === "1") return null;
  try {
    const clave = claveMapas();
    let p = clave ? await conORS(d, clave) : await conNominatim(d);
    // si con la calle no sale, al menos el centro del código postal y la población
    if (!p && !clave) p = await conNominatim({ ...d, direccion: "" });
    return p && enEspana(p) ? p : null;
  } catch {
    return null; // sin conexión o servicio caído: se sitúa a mano
  }
}

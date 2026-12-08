/**
 * Rutas fijas por técnico y día de la semana: orden de las visitas por cercanía y enlaces para el navegador del móvil.
 * Sin dependencias ni servicios de pago: se prueba aparte.
 */

export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;
export const DIAS_CORTO = ["L", "M", "X", "J", "V", "S", "D"] as const;

/** 1 = lunes … 7 = domingo */
export const nombreDia = (d: number) => DIAS[d - 1] ?? "";

/** Día de la semana ISO (1 = lunes … 7 = domingo) de una fecha, en hora de Madrid. */
export function diaSemanaMadrid(fecha = new Date()) {
  const corto = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", weekday: "short" }).format(fecha);
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(corto) + 1;
}

export type Punto = { lat: number; lng: number };

/** Distancia en línea recta en km (fórmula del haversine). */
export function distanciaKm(a: Punto, b: Punto) {
  const R = 6371;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Km de un recorrido en línea recta (desde el inicio, si se da, pasando por todos los puntos en orden). */
export function kmRecorrido(puntos: Punto[], inicio?: Punto | null) {
  const lista = inicio ? [inicio, ...puntos] : puntos;
  let km = 0;
  for (let i = 1; i < lista.length; i++) km += distanciaKm(lista[i - 1], lista[i]);
  return km;
}

/**
 * Ordena las paradas para recorrer menos km: empieza por la más cercana al inicio (la base de la empresa)
 * o, sin inicio, por la primera actual; va siempre a la más cercana y luego mejora el orden con 2-opt.
 * Las paradas sin coordenadas se quedan al final, en su orden de antes.
 */
export function ordenarPorCercania<T extends { lat: number | null; lng: number | null }>(paradas: T[], inicio?: Punto | null): T[] {
  const con = paradas.filter((p): p is T & Punto => p.lat != null && p.lng != null);
  const sin = paradas.filter((p) => p.lat == null || p.lng == null);
  if (con.length < 2) return [...con, ...sin];

  const pendientes = [...con];
  const orden: (T & Punto)[] = [];
  let actual: Punto = inicio ?? pendientes[0];
  while (pendientes.length) {
    let mejor = 0;
    for (let i = 1; i < pendientes.length; i++) {
      if (distanciaKm(actual, pendientes[i]) < distanciaKm(actual, pendientes[mejor])) mejor = i;
    }
    const siguiente = pendientes.splice(mejor, 1)[0];
    orden.push(siguiente);
    actual = siguiente;
  }

  // 2-opt: invierte tramos mientras el recorrido se acorte (ruta abierta: no vuelve al inicio)
  const total = (r: Punto[]) => kmRecorrido(r, inicio);
  let mejora = true;
  let vueltas = 0;
  while (mejora && vueltas++ < 50) {
    mejora = false;
    for (let i = 0; i < orden.length - 1; i++) {
      for (let k = i + 1; k < orden.length; k++) {
        const prueba = [...orden.slice(0, i), ...orden.slice(i, k + 1).reverse(), ...orden.slice(k + 1)];
        if (total(prueba) + 1e-9 < total(orden)) {
          orden.splice(0, orden.length, ...prueba);
          mejora = true;
        }
      }
    }
  }
  return [...orden, ...sin];
}

export type Parada = { direccion: string; codigoPostal: string; municipio: string; lat?: number | null; lng?: number | null };

/** «Calle Mayor 1, 17250 Platja d'Aro, España»: como se escribiría en el buscador del navegador. */
export function direccionTexto(p: Parada) {
  return [p.direccion, [p.codigoPostal, p.municipio].filter((x) => x?.trim()).join(" "), "España"]
    .map((x) => x?.trim())
    .filter(Boolean)
    .join(", ");
}

const destino = (p: Parada) => (p.lat != null && p.lng != null ? `${p.lat},${p.lng}` : direccionTexto(p));

/** Paradas intermedias que admite Google Maps en un enlace (en el móvil son 9 como mucho). */
export const MAX_PARADAS_GOOGLE = 9;

/**
 * Ruta en Google Maps desde donde esté el técnico, pasando por las paradas en orden.
 * Google admite 9 paradas intermedias: con más, se devuelven varios enlaces seguidos (tramos).
 */
export function enlacesGoogleMaps(paradas: Parada[]): string[] {
  const tramos: string[] = [];
  const porTramo = MAX_PARADAS_GOOGLE + 1;
  for (let i = 0; i < paradas.length; i += porTramo) {
    const tramo = paradas.slice(i, i + porTramo);
    const q = new URLSearchParams({ api: "1", destination: destino(tramo[tramo.length - 1]), travelmode: "driving" });
    // a partir del segundo tramo se sale de la última parada del tramo anterior
    if (i > 0) q.set("origin", destino(paradas[i - 1]));
    if (tramo.length > 1) q.set("waypoints", tramo.slice(0, -1).map(destino).join("|"));
    tramos.push(`https://www.google.com/maps/dir/?${q}`);
  }
  return tramos;
}

/** Navegar hasta una piscina con Google Maps. */
export function enlaceGoogleMapsPunto(p: Parada) {
  return `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination: destino(p), travelmode: "driving" })}`;
}

/** Waze solo navega a un destino cada vez: un enlace por parada. */
export function enlaceWaze(p: Parada) {
  const q = new URLSearchParams(p.lat != null && p.lng != null ? { ll: `${p.lat},${p.lng}`, navigate: "yes" } : { q: direccionTexto(p), navigate: "yes" });
  return `https://waze.com/ul?${q}`;
}

/**
 * Lee unas coordenadas pegadas a mano («41.8183, 3.0650», o un enlace de Google Maps con «@41.81,3.06» o «q=41.81,3.06»).
 * Solo admite puntos dentro de España (península, Baleares, Canarias, Ceuta y Melilla), con margen.
 */
export function leerCoordenadas(texto: string): Punto | null {
  const t = texto.trim();
  if (!t) return null;
  const m = /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/.exec(t) ?? /(-?\d{1,2}(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:[.,]\d+)?)/.exec(t);
  if (!m) return null;
  const lat = Number(m[1].replace(",", "."));
  const lng = Number(m[2].replace(",", "."));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return enEspana({ lat, lng }) ? { lat, lng } : null;
}

export function enEspana(p: Punto) {
  return p.lat >= 27 && p.lat <= 44.5 && p.lng >= -18.5 && p.lng <= 5;
}

"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export type PuntoMapa = { id: string; nombre: string; lat: number; lng: number; color: string; etiqueta: string; detalle?: string };

type Props = {
  puntos: PuntoMapa[];
  /** Base de la empresa (salida de la ruta). */
  base?: { lat: number; lng: number } | null;
  /** Une los puntos en orden con una línea (ruta). */
  linea?: boolean;
  bajo?: boolean;
};

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Mapa de OpenStreetMap con las piscinas numeradas en el orden de la ruta (Leaflet, sin claves ni coste). */
export function MapaRuta({ puntos, base, linea = false, bajo = false }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const clave = JSON.stringify([puntos, base, linea]);

  useEffect(() => {
    let mapa: import("leaflet").Map | null = null;
    let cancelado = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelado || !caja.current) return;
      mapa = L.map(caja.current, { scrollWheelZoom: false, attributionControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(mapa);
      mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
      const limites: [number, number][] = [];
      if (base) {
        L.marker([base.lat, base.lng], { icon: L.divIcon({ className: "", html: '<div class="marcador base">B</div>', iconSize: [28, 28], iconAnchor: [14, 14] }), title: "Base de la empresa" })
          .bindTooltip("Base de la empresa")
          .addTo(mapa);
        limites.push([base.lat, base.lng]);
      }
      for (const p of puntos) {
        const icono = L.divIcon({
          className: "",
          html: `<div class="marcador" style="background:${escapar(p.color)}">${escapar(p.etiqueta)}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker([p.lat, p.lng], { icon: icono, title: p.nombre })
          .bindPopup(`<strong>${escapar(p.nombre)}</strong>${p.detalle ? `<br>${escapar(p.detalle)}` : ""}`)
          .addTo(mapa);
        limites.push([p.lat, p.lng]);
      }
      if (linea && puntos.length > 1) {
        const recorrido: [number, number][] = [...(base ? [[base.lat, base.lng] as [number, number]] : []), ...puntos.map((p) => [p.lat, p.lng] as [number, number])];
        L.polyline(recorrido, { color: puntos[0].color, weight: 3, opacity: 0.75, dashArray: "6 6" }).addTo(mapa);
      }
      if (limites.length > 1) mapa.fitBounds(limites, { padding: [36, 36], maxZoom: 15 });
      else if (limites.length === 1) mapa.setView(limites[0], 15);
      else mapa.setView([40.2, -3.6], 6); // España
    })();
    return () => {
      cancelado = true;
      mapa?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  return <div ref={caja} className={bajo ? "mapa bajo" : "mapa"} role="region" aria-label="Mapa de la ruta" />;
}

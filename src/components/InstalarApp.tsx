"use client";

import { useEffect, useState } from "react";

type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/**
 * Botón «Descargar app»: instala la web como app en el móvil o el ordenador.
 * Android/Chrome/Edge: abre el aviso de instalación del navegador.
 * iPhone/iPad (Safari no tiene ese aviso) y otros: explica los pasos.
 * No se muestra si ya se está usando la app instalada.
 */
export function InstalarApp({ className = "secundario pequeno", texto = "Descargar app" }: { className?: string; texto?: string }) {
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [instalada, setInstalada] = useState(true); // oculto hasta saberlo en el navegador
  const [ayuda, setAyuda] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalada(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    const alPedir = (e: Event) => { e.preventDefault(); setEvento(e as EventoInstalar); };
    const alInstalar = () => { setInstalada(true); setEvento(null); };
    window.addEventListener("beforeinstallprompt", alPedir);
    window.addEventListener("appinstalled", alInstalar);
    return () => { window.removeEventListener("beforeinstallprompt", alPedir); window.removeEventListener("appinstalled", alInstalar); };
  }, []);

  if (instalada) return null;

  async function pulsar() {
    if (evento) {
      await evento.prompt();
      const { outcome } = await evento.userChoice;
      if (outcome === "accepted") setInstalada(true);
      setEvento(null);
      return;
    }
    setAyuda((v) => !v);
  }

  return (
    <span className="instalar-app">
      <button type="button" className={className} onClick={pulsar} aria-expanded={evento ? undefined : ayuda}>{texto}</button>
      {ayuda && (
        <span className="instalar-ayuda" role="note">
          <span>{ios
            ? <>En Safari, pulsa <strong>Compartir</strong> (el cuadrado con la flecha) y luego <strong>Añadir a pantalla de inicio</strong>.</>
            : <>Abre el menú del navegador (<strong>⋮</strong>) y pulsa <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</>}</span>
          <button type="button" className="secundario pequeno" onClick={() => setAyuda(false)}>Entendido</button>
        </span>
      )}
    </span>
  );
}

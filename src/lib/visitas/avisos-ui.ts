import "server-only";
import { urlApp } from "@/lib/config";
import { telefonoWhatsApp } from "@/lib/piscinas";
import { verFecha } from "@/lib/formularios";
import { enlaceEmail, enlaceWhatsApp, textoAviso } from "./aviso";
import type { VisitaCompleta } from "./consultas";

/** Enlaces de aviso al propietario para un parte (WhatsApp y email), según los datos del cliente. */
export function enlacesAviso(v: VisitaCompleta, empresa: string) {
  const c = v.piscina.cliente;
  const texto = textoAviso({
    contacto: c.contacto ?? (c.tipo === "PARTICULAR" ? c.nombre : null),
    piscina: v.piscina.nombre,
    fecha: v.fecha,
    empresa,
    url: `${urlApp()}/v/${v.token}`,
    fueraDeRango: v.fueraDeRango,
    cierre: v.cierre,
  });
  const tel = telefonoWhatsApp(c.telefono);
  const movil = tel && /^34[67]/.test(tel) ? tel : tel && !tel.startsWith("34") ? tel : null;
  return {
    whatsapp: movil ? enlaceWhatsApp(movil, texto) : null,
    email: c.email ? enlaceEmail(c.email, `Mantenimiento de la piscina ${v.piscina.nombre}`, texto) : null,
    enviado: v.avisoEnviadoEn ? `Avisado por ${v.avisoCanal === "EMAIL" ? "email" : "WhatsApp"} el ${verFecha(v.avisoEnviadoEn)}.` : null,
  };
}

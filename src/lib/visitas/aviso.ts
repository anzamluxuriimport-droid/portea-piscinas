/** Texto del aviso al propietario tras la visita (WhatsApp o email). Sin dependencias: se prueba aparte. */
export function textoAviso(d: { contacto: string | null; piscina: string; fecha: Date; empresa: string; url: string; fueraDeRango: boolean; cierre: boolean }) {
  const dia = new Intl.DateTimeFormat("es-ES", { timeZone: "Europe/Madrid", weekday: "long", day: "numeric", month: "long" }).format(d.fecha);
  const saludo = d.contacto ? `Hola, ${d.contacto.split(" ")[0]}.` : "Hola.";
  const estado = d.cierre
    ? "Algún valor del agua estaba en situación de no bañarse: en el parte verá lo que hemos hecho. Hasta que se normalice, mejor no usar la piscina."
    : d.fueraDeRango
      ? "Algún valor del agua estaba fuera de lo recomendado y ya lo hemos corregido; lo verá en el parte."
      : "El agua está en buen estado.";
  return `${saludo} Hoy, ${dia}, hemos hecho el mantenimiento de la piscina «${d.piscina}». ${estado}\n\nParte con los valores y las fotos: ${d.url}\n\n${d.empresa}`;
}

export function enlaceWhatsApp(telefono: string, texto: string) {
  return `https://wa.me/${telefono}?text=${encodeURIComponent(texto)}`;
}

export function enlaceEmail(email: string, asunto: string, texto: string) {
  return `mailto:${email}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto)}`;
}

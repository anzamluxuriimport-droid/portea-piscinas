/** Textos de las listas de la app (tipos de cliente y piscina, tratamiento, canal de aviso). Sin dependencias. */

export const TIPOS_CLIENTE = {
  PARTICULAR: "Particular",
  COMUNIDAD: "Comunidad de propietarios",
  HOTEL: "Hotel o turístico",
  EMPRESA: "Club, gimnasio u otra empresa",
} as const;

export const TIPOS_PISCINA = {
  PRIVADA: "Privada (vivienda)",
  COMUNITARIA: "Comunitaria",
  HOTEL: "Hotel, camping o turística",
  PUBLICA: "Pública, club o gimnasio",
} as const;

export const TIPOS_PISCINA_CORTO = { PRIVADA: "Privada", COMUNITARIA: "Comunitaria", HOTEL: "Hotel", PUBLICA: "Pública" } as const;

export const TRATAMIENTOS = { CLORO: "Cloro", SAL: "Sal (electrólisis)", BROMO: "Bromo", OXIGENO: "Oxígeno activo", OTRO: "Otro" } as const;

export const UBICACIONES = { EXTERIOR: "Exterior", INTERIOR: "Interior o cubierta" } as const;

export const CANALES_AVISO = { WHATSAPP: "WhatsApp", EMAIL: "Correo electrónico", NINGUNO: "No avisar" } as const;

/**
 * Lleva libro de registro de Sanidad (RD 742/2013, art. 2 y anexo): las de uso público (tipos 1 y 2: hoteles,
 * campings, clubes, municipales) y las comunitarias (tipo 3A). Las de una vivienda unifamiliar (3B), no.
 */
export function llevaLibroRegistro(tipo: keyof typeof TIPOS_PISCINA) {
  return tipo !== "PRIVADA";
}

/** Tipo de piscina que corresponde, por defecto, al tipo de cliente. */
export function tipoPiscinaPara(tipoCliente: keyof typeof TIPOS_CLIENTE): keyof typeof TIPOS_PISCINA {
  return ({ PARTICULAR: "PRIVADA", COMUNIDAD: "COMUNITARIA", HOTEL: "HOTEL", EMPRESA: "PUBLICA" } as const)[tipoCliente];
}

/** Valida un email sencillo (lo justo para avisar de errores de escritura). */
export const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

/**
 * Teléfono para enlaces de WhatsApp (wa.me): solo cifras y con prefijo de país.
 * Un móvil español de 9 cifras sin prefijo se completa con el 34. Null si no parece un teléfono.
 */
export function telefonoWhatsApp(tel: string | null | undefined) {
  if (!tel) return null;
  let d = tel.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  else if (d.startsWith("00")) d = d.slice(2);
  else if (/^[6789]\d{8}$/.test(d)) d = "34" + d;
  return /^\d{8,15}$/.test(d) ? d : null;
}

/** «1.234,5 m³» */
export function verVolumen(v: { toString(): string } | null | undefined) {
  if (v == null) return "";
  return `${Number(v.toString()).toLocaleString("es-ES", { maximumFractionDigits: 1 })} m³`;
}

/** «85 €» o «85,50 €» */
export function verEuros(v: { toString(): string } | number | null | undefined) {
  if (v == null) return "";
  const n = Number(v.toString());
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
}

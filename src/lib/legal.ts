/**
 * Datos del titular para los textos legales (LSSI-CE art. 10, RGPD art. 13).
 * El CIF y los datos registrales se leen del entorno: hasta que se pongan, los textos lo dicen.
 */
export const VERSION_LEGAL = "2026-12-09";

export function titular() {
  const nif = process.env.TITULAR_NIF || process.env.PRODUCTOR_SIF_NIF || null;
  return {
    nombre: "Portea Labs SL",
    nif,
    nifTexto: nif ?? "pendiente de publicar",
    domicilio: "Carretera dels Banys 39, 17430 Santa Coloma de Farners (Girona)",
    registro: process.env.TITULAR_REGISTRO || "Registro Mercantil de Girona (datos de inscripción pendientes de publicar)",
    email: "hola@portealabs.com",
    soporte: "soporte@portealabs.com",
    producto: "Portea Piscinas",
    web: "piscinas.portealabs.com",
  };
}

/** Proveedores que tratan datos por cuenta de Portea Labs (subencargados). */
export const SUBENCARGADOS = [
  { nombre: "Vercel Inc.", servicio: "Alojamiento de la aplicación (servidores en Frankfurt, Alemania)", garantia: "Servidores en la UE. Empresa de EE. UU. adherida al Marco de Privacidad de Datos UE-EE. UU. y con cláusulas contractuales tipo." },
  { nombre: "Supabase Inc.", servicio: "Base de datos y almacenamiento de fotos y documentos (Frankfurt, Alemania)", garantia: "Datos guardados en la UE. Cláusulas contractuales tipo para los accesos de soporte desde fuera de la UE." },
  { nombre: "Zoho Corporation B.V.", servicio: "Correo electrónico de soporte (hola@ y soporte@portealabs.com)", garantia: "Centro de datos en la UE." },
] as const;

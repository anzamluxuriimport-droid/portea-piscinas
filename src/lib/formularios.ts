/** Utilidades para leer formularios HTML en las server actions. */

export function txt(fd: FormData, campo: string): string {
  return String(fd.get(campo) ?? "").trim();
}

export function opc(fd: FormData, campo: string): string | null {
  const v = txt(fd, campo);
  return v === "" ? null : v;
}

export function num(fd: FormData, campo: string): number | null {
  const v = txt(fd, campo).replace(/\./g, "").replace(",", ".");
  if (v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function bool(fd: FormData, campo: string) {
  return fd.get(campo) === "on";
}

/** Desplazamiento (minutos) de Europe/Madrid respecto a UTC en un instante dado. */
function offsetMadrid(instante: Date) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Madrid",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(instante);
  const g = (t: string) => Number(partes.find((p) => p.type === t)!.value);
  const local = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"));
  return (local - instante.getTime()) / 60000;
}

/** Convierte "2026-12-01T08:00" (hora de Madrid, input datetime-local) a Date UTC. */
export function fechaMadrid(valor: string | null): Date | null {
  if (!valor) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(valor);
  if (!m) return null;
  const comoUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0));
  let d = new Date(comoUtc - offsetMadrid(new Date(comoUtc)) * 60000);
  d = new Date(comoUtc - offsetMadrid(d) * 60000); // corrige en cambios de hora
  return d;
}

/** Date UTC a valor de input datetime-local en hora de Madrid. */
export function aInputMadrid(d: Date | null | undefined, soloFecha = false): string {
  if (!d) return "";
  const local = new Date(d.getTime() + offsetMadrid(d) * 60000).toISOString();
  return soloFecha ? local.slice(0, 10) : local.slice(0, 16);
}

export function verFecha(d: Date | null | undefined, conHora = true) {
  if (!d) return "";
  return new Intl.DateTimeFormat("es-ES", {
    timeZone: "Europe/Madrid",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(conHora ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(d);
}

const NIF_LETRAS = "TRWAGMYFPDXBNJZSQVHLCKE";

/** Validación básica de NIF/NIE/CIF españoles (formato y letra de control en NIF/NIE). */
export function nifValido(nif: string): boolean {
  const v = nif.toUpperCase().replace(/[\s-]/g, "");
  if (/^\d{8}[A-Z]$/.test(v)) return NIF_LETRAS[Number(v.slice(0, 8)) % 23] === v[8];
  if (/^[XYZ]\d{7}[A-Z]$/.test(v)) {
    const n = Number("XYZ".indexOf(v[0]) + v.slice(1, 8));
    return NIF_LETRAS[n % 23] === v[8];
  }
  return /^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/.test(v);
}

/** IBAN con su dígito de control (ISO 13616, módulo 97). */
export function ibanValido(iban: string): boolean {
  const v = iban.toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(v)) return false;
  if (v.startsWith("ES") && v.length !== 24) return false;
  const reord = (v.slice(4) + v.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let resto = 0;
  for (const d of reord) resto = (resto * 10 + Number(d)) % 97;
  return resto === 1;
}

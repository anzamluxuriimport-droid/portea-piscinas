/**
 * «Ver demo» desde el panel interno de apps (panel-apps): Enric y Danilo entran en una demo de Portea Piscinas
 * con su nombre, para enseñarla a clientes sin darse de alta.
 *
 * El panel firma un enlace de 2 minutos con su clave privada Ed25519; aquí se comprueba con la clave PÚBLICA
 * de abajo (no es secreta: no hace falta ninguna variable). Es la misma clave que usan Portea, Bares, Agenda Hotel y BipBip.
 */
import { importJWK, jwtVerify, type JWTPayload } from "jose";
import { ErrorDemo } from "./demo-error";

export const EMISOR_PANEL = "panel-apps";
export const AUD_DEMO = "portea-piscinas:demo-entrar";
/** Clave pública del panel (sale de su PANEL_SECRETO; si se cambia, poner la nueva con `npm run clave-demo` del panel). */
export const CLAVE_PUBLICA_PANEL = { kty: "OKP", crv: "Ed25519", x: "SVV_cRJ1WjD6Rt0XFAgsBb9tWwZT60pTUyryJ3NFjMM" } as const;
/** Vida máxima de un enlace (los del panel duran 2 minutos). */
const VIDA_MAXIMA_S = 5 * 60;

export type EntradaDemo = { quien: string; nombre: string };

export async function verificarEnlacePanel(token: string, ahora = new Date(), clave: JsonWebKey = CLAVE_PUBLICA_PANEL): Promise<EntradaDemo> {
  let p: JWTPayload;
  try {
    const pub = await importJWK(clave as never, "EdDSA");
    ({ payload: p } = await jwtVerify(token, pub, { algorithms: ["EdDSA"], issuer: EMISOR_PANEL, audience: AUD_DEMO, currentDate: ahora }));
  } catch {
    throw new ErrorDemo("enlace no válido o caducado. Vuelve a pulsar «Ver demo» en el panel.");
  }
  if (typeof p.exp !== "number" || p.exp - ahora.getTime() / 1000 > VIDA_MAXIMA_S) throw new ErrorDemo("enlace no válido");
  if (typeof p.sub !== "string" || !/^[a-z0-9._-]{1,40}$/.test(p.sub)) throw new ErrorDemo("falta quién entra");
  const nombre = typeof p.nombre === "string" && p.nombre.trim() ? p.nombre.trim().slice(0, 40) : p.sub;
  return { quien: p.sub, nombre };
}

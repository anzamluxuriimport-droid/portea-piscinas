import { describe, expect, it } from "vitest";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { verificarEnlacePanel } from "./enlace-panel";

async function firmar(aud = "portea-piscinas:demo-entrar", sub = "enric", exp = "2m") {
  const { publicKey, privateKey } = await generateKeyPair("EdDSA", { crv: "Ed25519", extractable: true });
  const t = await new SignJWT({ nombre: "Enric" }).setProtectedHeader({ alg: "EdDSA" }).setIssuer("panel-apps")
    .setAudience(aud).setSubject(sub).setIssuedAt().setExpirationTime(exp).sign(privateKey);
  return { t, clave: (await exportJWK(publicKey)) as JsonWebKey };
}

describe("enlace «Ver demo» del panel", () => {
  it("acepta un enlace firmado para Portea Piscinas", async () => {
    const { t, clave } = await firmar();
    expect(await verificarEnlacePanel(t, new Date(), clave)).toEqual({ quien: "enric", nombre: "Enric" });
  });
  it("rechaza un enlace de otra app", async () => {
    const { t, clave } = await firmar("portea:demo-entrar");
    await expect(verificarEnlacePanel(t, new Date(), clave)).rejects.toThrow();
  });
  it("rechaza enlaces de vida larga", async () => {
    const { t, clave } = await firmar(undefined, "enric", "1h");
    await expect(verificarEnlacePanel(t, new Date(), clave)).rejects.toThrow("enlace no válido");
  });
  it("rechaza la clave equivocada", async () => {
    const { t } = await firmar();
    await expect(verificarEnlacePanel(t)).rejects.toThrow();
  });
});

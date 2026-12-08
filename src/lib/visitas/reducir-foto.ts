/** Reduce la foto en el móvil (lado mayor 1600 px, JPEG) para que el envío sea rápido y quepa en el límite. Solo en el navegador. */
export async function reducirFoto(archivo: File): Promise<Blob> {
  const bmp = await createImageBitmap(archivo).catch(() => null);
  if (!bmp) return archivo;
  const escala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * escala);
  c.height = Math.round(bmp.height * escala);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok) => c.toBlob((b) => ok(b ?? archivo), "image/jpeg", 0.8));
}

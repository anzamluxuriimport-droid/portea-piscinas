export function Mensaje({ ok, error }: { ok?: string; error?: string }) {
  if (error) return <p className="mensaje error" role="alert">{error}</p>;
  if (ok) return <p className="mensaje ok" role="status">{ok}</p>;
  return null;
}

export type ParamsMensaje = { ok?: string; error?: string };

/** «/clientes?ok=Cliente%20guardado» */
export function conMensaje(ruta: string, tipo: "ok" | "error", texto: string) {
  return `${ruta}${ruta.includes("?") ? "&" : "?"}${tipo}=${encodeURIComponent(texto)}`;
}

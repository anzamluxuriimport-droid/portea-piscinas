import { titular, VERSION_LEGAL } from "@/lib/legal";

/** CIF: si aún no está, se marca como pendiente. */
export function Cif() {
  const t = titular();
  return t.nif ? <>{t.nif}</> : <span className="pendiente">{t.nifTexto}</span>;
}

export function Actualizado() {
  return <p className="suave pequeno">Última actualización: {VERSION_LEGAL.split("-").reverse().join("/")}</p>;
}

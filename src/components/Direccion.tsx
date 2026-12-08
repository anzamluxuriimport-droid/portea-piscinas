"use client";
import { useRef, useState } from "react";
import { comunidadDe } from "@/lib/geo/espana";

type Poblacion = { municipio: string; provincia: string; comunidad: string };

type Props = {
  /** Nombres de los campos del formulario (cambian según el formulario: `codigoPostal`, `origenCodigoPostal`…). */
  nombres: { cp: string; municipio: string; provincia: string; pais?: string };
  valores?: { cp?: string | null; municipio?: string | null; provincia?: string | null; pais?: string | null };
  provinciaObligatoria?: boolean;
  /** false: se puede dejar en blanco (p. ej. dirección de facturación opcional). */
  obligatoria?: boolean;
};

const esEspana = (pais: string) => ["", "ES"].includes(pais.trim().toUpperCase());

/**
 * Código postal, población, provincia, comunidad autónoma y país.
 * En España, al escribir el código postal se rellenan solos la población, la provincia y la comunidad;
 * si el código tiene varias poblaciones, se elige de una lista. En el extranjero no se autocompleta nada.
 */
export function Direccion({ nombres, valores, provinciaObligatoria = false, obligatoria = true }: Props) {
  const [cp, setCp] = useState(valores?.cp ?? "");
  const [municipio, setMunicipio] = useState(valores?.municipio ?? "");
  const [provincia, setProvincia] = useState(valores?.provincia ?? "");
  const [pais, setPais] = useState(valores?.pais ?? "ES");
  const [opciones, setOpciones] = useState<string[]>([]);
  const [aviso, setAviso] = useState("");
  const peticion = useRef<AbortController | null>(null);

  const espana = esEspana(pais);
  const comunidad = espana ? comunidadDe(provincia, cp) ?? "" : "";

  async function buscar(valorCp: string, valorPais: string, admitir4Cifras = false) {
    peticion.current?.abort();
    setOpciones([]);
    setAviso("");
    const codigo = valorCp.replace(/\s/g, "");
    // Con 4 cifras solo al salir del campo ("8001" → "08001"); mientras se escribe, se espera a la quinta
    if (!esEspana(valorPais) || !(admitir4Cifras ? /^\d{4,5}$/ : /^\d{5}$/).test(codigo)) return;
    const ctrl = new AbortController();
    peticion.current = ctrl;
    let lista: Poblacion[];
    try {
      const r = await fetch(`/api/codigo-postal/${codigo}`, { signal: ctrl.signal });
      if (!r.ok) return;
      lista = await r.json();
    } catch {
      return; // sin conexión o petición sustituida: se escribe a mano
    }
    if (codigo.length === 4) setCp("0" + codigo);
    if (!lista.length) {
      setAviso("No encuentro este código postal. Escribe la población a mano.");
      return;
    }
    setProvincia(lista[0].provincia);
    if (lista.length === 1) {
      setMunicipio(lista[0].municipio);
    } else {
      const poblaciones = lista.map((p) => p.municipio);
      setOpciones(poblaciones);
      setMunicipio((actual) => (poblaciones.includes(actual) ? actual : ""));
    }
  }

  return (
    <>
      <label>Código postal
        <input
          name={nombres.cp}
          value={cp}
          onChange={(e) => { setCp(e.target.value); buscar(e.target.value, pais); }}
          onBlur={(e) => { if (/^\d{4}$/.test(e.target.value.trim())) buscar(e.target.value, pais, true); }}
          inputMode={espana ? "numeric" : "text"}
          autoComplete="postal-code"
          required={obligatoria}
        />
        {aviso && <span className="suave">{aviso}</span>}
      </label>
      <label>Población
        {opciones.length > 0 ? (
          <select
            name={nombres.municipio}
            value={municipio}
            onChange={(e) => (e.target.value === "\u0000otra" ? (setOpciones([]), setMunicipio("")) : setMunicipio(e.target.value))}
            required={obligatoria}
          >
            <option value="">Elige población ({opciones.length})…</option>
            {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
            <option value={"\u0000otra"}>Otra (escribirla)</option>
          </select>
        ) : (
          <input name={nombres.municipio} value={municipio} onChange={(e) => setMunicipio(e.target.value)} autoComplete="address-level2" required={obligatoria} />
        )}
      </label>
      <label>Provincia
        <input name={nombres.provincia} value={provincia} onChange={(e) => setProvincia(e.target.value)} required={obligatoria && provinciaObligatoria} />
      </label>
      {espana && (
        <label>Comunidad autónoma
          <input value={comunidad} readOnly tabIndex={-1} placeholder="Sale del código postal" aria-readonly="true" style={{ background: "transparent" }} />
        </label>
      )}
      {nombres.pais && (
        <label>País (código ISO)
          <input
            name={nombres.pais}
            value={pais}
            onChange={(e) => { setPais(e.target.value); buscar(cp, e.target.value); }}
            maxLength={2}
            required
          />
          {!espana && <span className="suave">Fuera de España la población y la provincia se escriben a mano.</span>}
        </label>
      )}
    </>
  );
}

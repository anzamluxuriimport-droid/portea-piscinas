"use client";
import { useState } from "react";

/** Nombre del producto: se elige de la lista habitual (y rellena la unidad) o se escribe uno propio. */
export function ElegirProducto({ nombre, lista }: { nombre: string; lista: { nombre: string; unidad: string; grupo: string }[] }) {
  const enLista = lista.some((x) => x.nombre === nombre);
  const [otro, setOtro] = useState(nombre !== "" && !enLista);
  const [valor, setValor] = useState(nombre);
  return (
    <>
      <label>Producto
        <select
          value={otro ? "__otro" : valor}
          onChange={(e) => {
            if (e.target.value === "__otro") { setOtro(true); setValor(""); return; }
            setOtro(false);
            setValor(e.target.value);
            const u = lista.find((x) => x.nombre === e.target.value)?.unidad;
            const sel = document.getElementById("unidad-producto") as HTMLSelectElement | null;
            if (u && sel) sel.value = u;
          }}
          required={!otro}
        >
          <option value="">Elige un producto…</option>
          {[...new Set(lista.map((x) => x.grupo))].map((g) => (
            <optgroup key={g} label={g}>
              {lista.filter((x) => x.grupo === g).map((x) => <option key={x.nombre} value={x.nombre}>{x.nombre}</option>)}
            </optgroup>
          ))}
          <option value="__otro">Otro (escribirlo)…</option>
        </select>
      </label>
      {otro ? (
        <label>Nombre del producto<input name="nombre" required maxLength={120} value={valor} onChange={(e) => setValor(e.target.value)} autoFocus /></label>
      ) : (
        <input type="hidden" name="nombre" value={valor} />
      )}
    </>
  );
}

import { Direccion } from "@/components/Direccion";
import { TIPOS_PISCINA, TRATAMIENTOS, UBICACIONES, tipoPiscinaPara } from "@/lib/piscinas";
import { DIAS } from "@/lib/rutas";
import type { Cliente, Piscina, Tecnico } from "@/generated/prisma/client";

type Props = {
  p?: Piscina | null;
  clientes: Pick<Cliente, "id" | "nombre" | "tipo" | "direccion" | "codigoPostal" | "municipio" | "provincia">[];
  tecnicos: Pick<Tecnico, "id" | "nombre">[];
  /** Técnico de cada día ya asignado (1 = lunes … 7 = domingo). */
  dias?: Map<number, string>;
  clienteId?: string;
};

/** Campos de la piscina (alta y edición), con los días de visita. */
export function CamposPiscina({ p, clientes, tecnicos, dias = new Map(), clienteId }: Props) {
  const cliente = clientes.find((c) => c.id === (p?.clienteId ?? clienteId));
  const coords = p?.latitud != null && p.longitud != null ? `${p.latitud.toFixed(6)}, ${p.longitud.toFixed(6)}` : "";
  const unSolo = tecnicos.length === 1;
  return (
    <>
      <fieldset>
        <legend>Piscina</legend>
        <div className="rejilla">
          <label>Cliente
            <select name="clienteId" defaultValue={cliente?.id ?? ""} required>
              <option value="">Elige el cliente…</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </label>
          <label>Nombre para la ruta<input name="nombre" defaultValue={p?.nombre ?? cliente?.nombre ?? ""} placeholder="Casa Puig · Les Dunes grande" required /></label>
          <label>Tipo
            <select name="tipo" defaultValue={p?.tipo ?? (cliente ? tipoPiscinaPara(cliente.tipo) : "PRIVADA")}>
              {Object.entries(TIPOS_PISCINA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <span className="ayuda">Comunitarias, hoteles y públicas llevan libro de registro de Sanidad.</span>
          </label>
          <label>Ubicación
            <select name="ubicacion" defaultValue={p?.ubicacion ?? "EXTERIOR"}>
              {Object.entries(UBICACIONES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="check"><input type="checkbox" name="climatizada" defaultChecked={p?.climatizada ?? false} /> Agua climatizada</label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Dirección</legend>
        <div className="rejilla">
          <label className="ancho">Dirección<input name="direccion" defaultValue={p?.direccion ?? cliente?.direccion ?? ""} autoComplete="street-address" required /></label>
          <Direccion
            nombres={{ cp: "codigoPostal", municipio: "municipio", provincia: "provincia" }}
            valores={{ cp: p?.codigoPostal ?? cliente?.codigoPostal, municipio: p?.municipio ?? cliente?.municipio, provincia: p?.provincia ?? cliente?.provincia }}
            provinciaObligatoria
          />
          <label className="ancho">Coordenadas <span className="ayuda">(opcional: se buscan solas con la dirección; si el punto no es exacto, pega aquí las de Google Maps)</span>
            <input name="coordenadas" defaultValue={coords} placeholder="41.817200, 3.066700" inputMode="decimal" />
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Agua y equipo</legend>
        <div className="rejilla">
          <label>Volumen (m³)<input name="volumenM3" inputMode="decimal" defaultValue={p?.volumenM3?.toString().replace(".", ",") ?? ""} placeholder="48" /></label>
          <label>Tratamiento
            <select name="tratamiento" defaultValue={p?.tratamiento ?? "CLORO"}>
              {Object.entries(TRATAMIENTOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Cuota mensual (€, sin IVA)<input name="precioMensual" inputMode="decimal" defaultValue={p?.precioMensual?.toString().replace(".", ",") ?? ""} placeholder="85" /></label>
          <label className="ancho">Equipo<textarea name="equipo" defaultValue={p?.equipo ?? ""} placeholder="Filtro de arena 600 mm, bomba 1 CV, clorador salino…" /></label>
          <label className="ancho">Acceso <span className="ayuda">(lo ve el técnico en su ruta)</span><textarea name="acceso" defaultValue={p?.acceso ?? ""} placeholder="Llave en el buzón · Código puerta 1234 · Perro suelto por las mañanas" /></label>
          <label className="ancho">Notas<textarea name="notas" defaultValue={p?.notas ?? ""} /></label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Días de visita</legend>
        {tecnicos.length === 0 ? (
          <p className="mensaje aviso">Aún no hay técnicos. <a href="/tecnicos">Da de alta uno</a> para ponerla en una ruta.</p>
        ) : unSolo ? (
          <div className="dias-visita">
            {DIAS.map((nombre, i) => (
              <label key={nombre} className="dia">
                <input type="checkbox" name={`dia${i + 1}`} value={tecnicos[0].id} defaultChecked={dias.has(i + 1)} />
                <span>{nombre}</span>
              </label>
            ))}
          </div>
        ) : (
          <div className="rejilla" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
            {DIAS.map((nombre, i) => (
              <label key={nombre}>{nombre}
                <select name={`dia${i + 1}`} defaultValue={dias.get(i + 1) ?? ""}>
                  <option value="">—</option>
                  {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
              </label>
            ))}
          </div>
        )}
        {tecnicos.length > 0 && <p className="ayuda" style={{ marginTop: 8 }}>Se añade al final de la ruta de ese día. El orden se cambia en Rutas.</p>}
      </fieldset>
    </>
  );
}

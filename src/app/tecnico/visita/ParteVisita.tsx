"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { evaluar, type Medida, type Valores } from "@/lib/visitas/calidad-agua";
import { leerMedida } from "@/lib/visitas/parte";
import { guardarVisita } from "./acciones";

type MedidaUI = { clave: Medida; nombre: string; unidad: string; rango: string; ayuda: string | null; anterior: number | null };
type Producto = { id: string; nombre: string; unidad: string; grupo: string };
type Foto = { blob: Blob; url: string };

/** Reduce la foto en el móvil (lado mayor 1600 px, JPEG) para que el envío sea rápido y quepa en el límite. */
async function reducir(archivo: File): Promise<Blob> {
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

const numero = (n: number) => n.toLocaleString("es-ES", { maximumFractionDigits: 2 });

export function ParteVisita(props: {
  piscinaId: string;
  medidas: MedidaUI[];
  interior: boolean;
  climatizada: boolean;
  tareas: { clave: string; texto: string }[];
  productos: Producto[];
  maxFotos: number;
}) {
  const [valores, setValores] = useState<Record<string, string>>({});
  const [transparente, setTransparente] = useState<"" | "si" | "no">("");
  const [filas, setFilas] = useState(1);
  const [antes, setAntes] = useState<Foto[]>([]);
  const [despues, setDespues] = useState<Foto[]>([]);
  const [firma, setFirma] = useState("");
  const [error, setError] = useState("");
  const [enviando, empezar] = useTransition();

  const avisos = useMemo(() => {
    const v: Valores = { interior: props.interior, climatizada: props.climatizada, transparente: transparente === "" ? null : transparente === "si" };
    for (const m of props.medidas) {
      const n = leerMedida(valores[m.clave]);
      if (n != null && !Number.isNaN(n)) v[m.clave] = n;
    }
    return evaluar(v);
  }, [valores, transparente, props.medidas, props.interior, props.climatizada]);
  const estadoDe = (c: string) => avisos.find((a) => a.clave === c)?.estado;
  const hayCierre = avisos.some((a) => a.estado === "cierre");

  async function anadirFotos(lista: FileList | null, poner: React.Dispatch<React.SetStateAction<Foto[]>>) {
    if (!lista) return;
    const libres = props.maxFotos - antes.length - despues.length;
    const nuevas = await Promise.all([...lista].slice(0, Math.max(0, libres)).map(async (f) => {
      const blob = await reducir(f);
      return { blob, url: URL.createObjectURL(blob) };
    }));
    if (lista.length > libres) setError(`Como máximo ${props.maxFotos} fotos por visita`);
    poner((x) => [...x, ...nuevas]);
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    antes.forEach((f, i) => fd.append("fotosAntes", f.blob, `antes-${i + 1}.jpg`));
    despues.forEach((f, i) => fd.append("fotosDespues", f.blob, `despues-${i + 1}.jpg`));
    if (firma) fd.set("firma", firma);
    empezar(async () => {
      const r = await guardarVisita(fd);
      if (r?.error) {
        setError(r.error);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  return (
    <form onSubmit={enviar} className="parte" noValidate>
      <input type="hidden" name="piscinaId" value={props.piscinaId} />
      {error && <p className="mensaje error" role="alert">{error}</p>}

      <section className="tarjeta">
        <h2>Agua</h2>
        <div className="medidas">
          {props.medidas.map((m) => {
            const e = estadoDe(m.clave);
            return (
              <label key={m.clave} className={`medida${e ? ` ${e}` : ""}`}>
                <span className="nombre">{m.nombre}</span>
                <span className="campo">
                  <input
                    name={m.clave}
                    inputMode="decimal"
                    autoComplete="off"
                    value={valores[m.clave] ?? ""}
                    onChange={(ev) => setValores((v) => ({ ...v, [m.clave]: ev.target.value }))}
                    placeholder={m.anterior != null ? numero(m.anterior) : ""}
                    aria-describedby={`r-${m.clave}`}
                  />
                  {m.unidad && <span className="unidad">{m.unidad}</span>}
                </span>
                <span className="rango" id={`r-${m.clave}`}>{e === "cierre" ? "Cierre del vaso" : e === "fuera" ? "Fuera de rango" : "Correcto"}: {m.rango}</span>
              </label>
            );
          })}
        </div>
        <fieldset className="transparencia">
          <legend>¿Se ve bien el desagüe de fondo?</legend>
          <div className="dias-visita">
            {(["si", "no"] as const).map((o) => (
              <label key={o} className="dia">
                <input type="radio" name="transparente" value={o} checked={transparente === o} onChange={() => setTransparente(o)} />
                <span>{o === "si" ? "Sí" : "No"}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      {avisos.length > 0 && (
        <section className={`tarjeta avisos-agua${hayCierre ? " cierre" : ""}`} aria-live="polite">
          <h2>{hayCierre ? "Situación de cierre del vaso" : "Valores fuera de rango"}</h2>
          <ul>{avisos.map((a) => <li key={a.clave}>{a.texto}</li>)}</ul>
          {hayCierre && <p className="pequeno">Si es de uso colectivo, el titular debe cerrar el baño hasta normalizar el agua y avisar a Sanidad según su comunidad autónoma (RD 742/2013, arts. 12 y 13).</p>}
          <label>
            Medidas correctoras que has tomado
            <textarea name="medidasCorrectoras" rows={3} required placeholder="Ej.: añadido 1 kg de minorador de pH; filtración en marcha 8 h" />
          </label>
        </section>
      )}

      <section className="tarjeta">
        <h2>Tareas</h2>
        <div className="chips">
          {props.tareas.map((t) => (
            <label key={t.clave} className="chip">
              <input type="checkbox" name="tareas" value={t.clave} />
              <span>{t.texto}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="tarjeta">
        <h2>Productos usados</h2>
        {props.productos.length === 0 ? (
          <p className="suave pequeno">La oficina aún no ha creado el catálogo de productos.</p>
        ) : (
          <>
            {Array.from({ length: filas }, (_, i) => (
              <div key={i} className="fila-producto">
                <select name="productoId" defaultValue="" aria-label={`Producto ${i + 1}`}>
                  <option value="">Producto…</option>
                  {[...new Set(props.productos.map((p) => p.grupo))].map((g) => (
                    <optgroup key={g} label={g}>
                      {props.productos.filter((p) => p.grupo === g).map((p) => <option key={p.id} value={p.id}>{p.nombre} ({p.unidad})</option>)}
                    </optgroup>
                  ))}
                </select>
                <input name="cantidad" inputMode="decimal" placeholder="Cantidad" aria-label={`Cantidad ${i + 1}`} />
              </div>
            ))}
            <button type="button" className="secundario pequeno" onClick={() => setFilas((f) => f + 1)}>+ Otro producto</button>
          </>
        )}
      </section>

      <section className="tarjeta">
        <h2>Fotos</h2>
        <p className="suave pequeno" style={{ marginTop: 0 }}>Hasta {props.maxFotos} en total. Evita que salgan personas.</p>
        {([["Antes", antes, setAntes], ["Después", despues, setDespues]] as const).map(([titulo, lista, poner]) => (
          <div key={titulo} className="fotos">
            <strong>{titulo}</strong>
            <div className="miniaturas">
              {lista.map((f, i) => (
                <span key={f.url} className="miniatura">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.url} alt={`${titulo} ${i + 1}`} />
                  <button type="button" aria-label="Quitar foto" onClick={() => poner((x) => x.filter((y) => y !== f))}>×</button>
                </span>
              ))}
              <label className="anadir-foto">
                <input type="file" accept="image/*" capture="environment" multiple onChange={(ev) => { anadirFotos(ev.target.files, poner); ev.target.value = ""; }} />
                <span>+ Foto</span>
              </label>
            </div>
          </div>
        ))}
      </section>

      <section className="tarjeta">
        <h2>Observaciones</h2>
        <textarea name="observaciones" rows={3} placeholder="Lo que deba saber el propietario o la oficina" aria-label="Observaciones" />
      </section>

      <section className="tarjeta">
        <h2>Firma del cliente <span className="suave pequeno">(opcional)</span></h2>
        <Firma onCambio={setFirma} />
        {firma && (
          <label style={{ marginTop: 8 }}>
            Nombre de quien firma
            <input name="firmaNombre" autoComplete="off" />
          </label>
        )}
      </section>

      <div className="barra-guardar">
        <button type="submit" disabled={enviando} style={{ width: "100%" }}>{enviando ? "Guardando…" : "Guardar parte"}</button>
      </div>
    </form>
  );
}

/** Lienzo para firmar con el dedo. Devuelve un PNG en data URL. */
function Firma({ onCambio }: { onCambio: (d: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dibujando = useRef(false);
  const [vacia, setVacia] = useState(true);

  useEffect(() => {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    c.width = Math.round(r.width * 2);
    c.height = Math.round(r.height * 2);
    const ctx = c.getContext("2d")!;
    ctx.scale(2, 2);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";
  }, []);

  const punto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  return (
    <div className="firma">
      <canvas
        ref={ref}
        aria-label="Zona para firmar"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dibujando.current = true;
          const ctx = e.currentTarget.getContext("2d")!;
          ctx.beginPath();
          ctx.moveTo(...punto(e));
        }}
        onPointerMove={(e) => {
          if (!dibujando.current) return;
          const ctx = e.currentTarget.getContext("2d")!;
          ctx.lineTo(...punto(e));
          ctx.stroke();
        }}
        onPointerUp={(e) => {
          if (!dibujando.current) return;
          dibujando.current = false;
          setVacia(false);
          onCambio(e.currentTarget.toDataURL("image/png"));
        }}
      />
      {!vacia && (
        <button
          type="button"
          className="secundario pequeno"
          onClick={() => {
            const c = ref.current!;
            c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
            setVacia(true);
            onCambio("");
          }}
        >
          Borrar firma
        </button>
      )}
    </div>
  );
}

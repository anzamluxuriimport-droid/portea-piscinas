"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reducirFoto } from "@/lib/visitas/reducir-foto";
import { subirFotosEquipo } from "@/app/(oficina)/piscinas/acciones";

/** Subir fotos del equipo: se reducen en el móvil antes de enviarlas. */
export function SubirFotosEquipo({ piscinaId }: { piscinaId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [descripcion, setDescripcion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, empezar] = useTransition();
  const router = useRouter();

  function enviar() {
    const lista = input.current?.files;
    if (!lista?.length) return setError("Elige al menos una foto");
    setError(null);
    empezar(async () => {
      const fd = new FormData();
      fd.set("piscinaId", piscinaId);
      fd.set("descripcion", descripcion);
      for (const f of Array.from(lista)) fd.append("fotos", new File([await reducirFoto(f)], "foto.jpg", { type: "image/jpeg" }));
      const r = await subirFotosEquipo(fd);
      if (r.error) return setError(r.error);
      if (input.current) input.current.value = "";
      setDescripcion("");
      router.refresh();
    });
  }

  return (
    <div className="rejilla" style={{ gridTemplateColumns: "1fr", marginTop: 12 }}>
      <label>Fotos<input ref={input} type="file" accept="image/*" multiple name="fotos" /></label>
      <label>Qué se ve (opcional)<input value={descripcion} onChange={(e) => setDescripcion(e.target.value)} maxLength={120} placeholder="Depuradora, filtro de arena, clorador salino…" /></label>
      {error && <p className="mensaje error" role="alert">{error}</p>}
      <div><button type="button" className="secundario" onClick={enviar} disabled={enviando}>{enviando ? "Subiendo…" : "Subir fotos"}</button></div>
    </div>
  );
}

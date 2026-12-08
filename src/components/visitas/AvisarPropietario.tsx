"use client";
import { useTransition } from "react";
import { marcarAviso } from "@/app/tecnico/visita/acciones";

/** Botones para mandar el parte al propietario por WhatsApp o email; anota el aviso en el parte. */
export function AvisarPropietario({ id, whatsapp, email, enviado }: { id: string; whatsapp: string | null; email: string | null; enviado: string | null }) {
  const [enviando, empezar] = useTransition();
  const abrir = (url: string, canal: "WHATSAPP" | "EMAIL") =>
    empezar(async () => {
      await marcarAviso(id, canal).catch(() => undefined);
      window.location.href = url;
    });
  if (!whatsapp && !email) return <p className="suave pequeno">El cliente no tiene teléfono móvil ni email para avisarle.</p>;
  return (
    <div>
      {enviado && <p className="suave pequeno" style={{ marginTop: 0 }}>{enviado}</p>}
      <div className="acciones" style={{ marginTop: 0 }}>
        {whatsapp && <button type="button" disabled={enviando} onClick={() => abrir(whatsapp, "WHATSAPP")}>Enviar por WhatsApp</button>}
        {email && <button type="button" className={whatsapp ? "secundario" : undefined} disabled={enviando} onClick={() => abrir(email, "EMAIL")}>Enviar por email</button>}
      </div>
    </div>
  );
}

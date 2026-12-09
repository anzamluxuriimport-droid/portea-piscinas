"use client";
import { useFormStatus } from "react-dom";
import { verDemo } from "@/app/demo/acciones";

function Boton({ texto, className }: { texto: string; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending}>{pending ? "Preparando la demo…" : texto}</button>;
}

/** Botón «Ver demo»: entra en una empresa de ejemplo con rutas, partes y facturas, sin registrarse. */
export function BotonDemo({ texto = "Ver demo", className = "secundario" }: { texto?: string; className?: string }) {
  return (
    <form action={verDemo} className="en-linea">
      <Boton texto={texto} className={className} />
    </form>
  );
}

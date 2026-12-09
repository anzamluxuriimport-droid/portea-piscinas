"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icono } from "./Iconos";

export type Enlace = { href: string; texto: string; icono: keyof typeof Icono };
export type Grupo = { titulo: string; enlaces: Enlace[] };

/** Menú de la app: una fila deslizable en el móvil y un menú lateral con grupos en el ordenador (≥1024 px). */
export function Menu({ grupos }: { grupos: Grupo[] }) {
  const ruta = usePathname();
  return (
    <nav className="menu" aria-label="Menú principal">
      {grupos.map((g) => (
        <div key={g.titulo} style={{ display: "contents" }}>
          <span className="titulo-grupo">{g.titulo}</span>
          {g.enlaces.map((e) => {
            const I = Icono[e.icono];
            const activo = ruta === e.href || ruta.startsWith(e.href + "/");
            return (
              <Link key={e.href} href={e.href} aria-current={activo ? "page" : undefined}>
                <I />
                {e.texto}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

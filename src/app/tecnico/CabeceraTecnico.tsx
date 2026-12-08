import Link from "next/link";
import { salir } from "@/lib/acciones-comunes";
import { Marca } from "@/components/Marca";
import { InstalarApp } from "@/components/InstalarApp";

/** Barra superior de las pantallas del técnico (móvil). */
export function CabeceraTecnico({ oficina }: { oficina: boolean }) {
  return (
    <header className="barra">
      <div className="barra-interior">
        <Marca href="/tecnico" />
        <div className="sesion" style={{ marginLeft: "auto" }}>
          <InstalarApp />
          {oficina && <Link className="boton secundario pequeno" href="/panel">Oficina</Link>}
          <form action={salir}><button className="secundario pequeno" type="submit">Salir</button></form>
        </div>
      </div>
    </header>
  );
}

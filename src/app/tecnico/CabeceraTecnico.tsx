import Link from "next/link";
import { salir } from "@/lib/acciones-comunes";
import { Marca } from "@/components/Marca";

/** Barra superior de las pantallas del técnico (móvil). */
export function CabeceraTecnico({ oficina }: { oficina: boolean }) {
  return (
    <header className="barra">
      <div className="barra-interior">
        <Marca href="/tecnico" />
        <div className="sesion" style={{ marginLeft: "auto" }}>
          {oficina && <Link className="boton secundario pequeno" href="/panel">Oficina</Link>}
          <form action={salir}><button className="secundario pequeno" type="submit">Salir</button></form>
        </div>
      </div>
    </header>
  );
}

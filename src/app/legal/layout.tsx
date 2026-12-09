import Link from "next/link";
import { Marca } from "@/components/Marca";
import { PieLegal } from "@/components/PieLegal";

export default function LayoutLegal({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="barra">
        <div className="barra-interior">
          <Marca href="/" />
          <Link className="boton secundario pequeno" href="/login" style={{ marginLeft: "auto" }}>Entrar</Link>
        </div>
      </header>
      <main className="contenedor legal">{children}</main>
      <PieLegal />
    </>
  );
}

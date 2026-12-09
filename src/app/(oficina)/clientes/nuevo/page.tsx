import type { Metadata } from "next";
import Link from "next/link";
import { OFICINA, requerir } from "@/lib/auth";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { CamposCliente } from "../FormCliente";
import { crearCliente } from "../acciones";

export const metadata: Metadata = { title: "Nuevo cliente" };

export default async function NuevoCliente({ searchParams }: { searchParams: Promise<ParamsMensaje> }) {
  await requerir(...OFICINA);
  const p = await searchParams;
  return (
    <>
      <div className="cabecera">
        <div>
          <div className="migas"><Link href="/clientes">Clientes</Link> /</div>
          <h1>Nuevo cliente</h1>
        </div>
      </div>
      <Mensaje {...p} />
      <form action={crearCliente} className="tarjeta">
        <CamposCliente />
        <div className="acciones">
          <button type="submit">Guardar y añadir su piscina</button>
          <Link className="boton secundario" href="/clientes">Cancelar</Link>
        </div>
      </form>
    </>
  );
}

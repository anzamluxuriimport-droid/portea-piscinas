import type { Metadata } from "next";
import Link from "next/link";
import { OFICINA, requerir } from "@/lib/auth";
import { Mensaje, type ParamsMensaje } from "@/components/Mensaje";
import { CamposPiscina } from "../FormPiscina";
import { crearPiscina } from "../acciones";
import { listasFormulario } from "../datos";

export const metadata: Metadata = { title: "Nueva piscina" };

export default async function NuevaPiscina({ searchParams }: { searchParams: Promise<ParamsMensaje & { cliente?: string }> }) {
  await requerir(...OFICINA);
  const p = await searchParams;
  const { clientes, tecnicos } = await listasFormulario();
  const cliente = clientes.find((c) => c.id === p.cliente);
  return (
    <>
      <div className="cabecera">
        <div>
          <div className="migas">
            {cliente ? <><Link href="/clientes">Clientes</Link> / <Link href={`/clientes/${cliente.id}`}>{cliente.nombre}</Link> /</> : <><Link href="/piscinas">Piscinas</Link> /</>}
          </div>
          <h1>Nueva piscina</h1>
        </div>
      </div>
      <Mensaje {...p} />
      {!clientes.length ? (
        <p className="mensaje aviso">Primero da de alta el cliente (propietario, comunidad u hotel). <Link href="/clientes/nuevo">Nuevo cliente</Link></p>
      ) : (
        <form action={crearPiscina} className="tarjeta">
          <CamposPiscina clientes={clientes} tecnicos={tecnicos} clienteId={cliente?.id} />
          <div className="acciones">
            <button type="submit">Guardar piscina</button>
            <Link className="boton secundario" href={cliente ? `/clientes/${cliente.id}` : "/piscinas"}>Cancelar</Link>
          </div>
        </form>
      )}
    </>
  );
}

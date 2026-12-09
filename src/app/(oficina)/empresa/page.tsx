import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { empresaActual } from "@/lib/empresa/contexto";
import { accesoEmpresa } from "@/lib/empresa/acceso";
import { excesoPlan, PLANES, euros } from "@/lib/empresa/suscripcion";
import { nifValido, opc, txt, verFecha } from "@/lib/formularios";
import { leerCoordenadas } from "@/lib/rutas";
import { localizarDireccion } from "@/lib/geo/localizar";
import { Direccion } from "@/components/Direccion";
import { MapaRuta } from "@/components/MapaRuta";
import { Mensaje, conMensaje, type ParamsMensaje } from "@/components/Mensaje";

export const metadata: Metadata = { title: "Empresa" };

async function guardarEmpresa(fd: FormData) {
  "use server";
  await requerir("ADMIN");
  const id = await empresaActual();
  const datos = {
    razonSocial: txt(fd, "razonSocial"),
    nif: txt(fd, "nif").toUpperCase().replace(/[\s-]/g, ""),
    direccion: txt(fd, "direccion"),
    codigoPostal: txt(fd, "codigoPostal"),
    municipio: txt(fd, "municipio"),
    provincia: txt(fd, "provincia"),
    telefono: opc(fd, "telefono"),
    email: opc(fd, "email"),
  };
  if (!datos.razonSocial) redirect(conMensaje("/empresa", "error", "Escribe el nombre o razón social"));
  if (!nifValido(datos.nif)) redirect(conMensaje("/empresa", "error", "El NIF no es válido"));
  const antes = await db.empresa.findUnique({ where: { id }, select: { direccion: true, codigoPostal: true, municipio: true, latitud: true, longitud: true } });
  // base de las rutas: coordenadas pegadas, o la dirección de la empresa en el mapa
  let base = leerCoordenadas(txt(fd, "coordenadas"));
  let aviso = "";
  if (!base) {
    const misma = antes && antes.direccion === datos.direccion && antes.codigoPostal === datos.codigoPostal && antes.municipio === datos.municipio;
    base = misma && antes.latitud != null ? { lat: antes.latitud, lng: antes.longitud! } : await localizarDireccion(datos);
    if (!base) aviso = " No he encontrado la dirección en el mapa: pega las coordenadas del almacén para que las rutas salgan desde allí.";
  }
  await db.empresa.update({ where: { id }, data: { ...datos, latitud: base?.lat ?? null, longitud: base?.lng ?? null } });
  revalidatePath("/empresa");
  redirect(conMensaje("/empresa", aviso ? "error" : "ok", `Datos guardados.${aviso}`));
}

export default async function Empresa({ searchParams }: { searchParams: Promise<ParamsMensaje> }) {
  const s = await requerir(...OFICINA);
  const p = await searchParams;
  const id = await empresaActual();
  const [e, a, tecnicos, piscinas] = await Promise.all([
    db.empresa.findUnique({ where: { id } }),
    accesoEmpresa(id),
    db.tecnico.count({ where: { activo: true } }),
    db.piscina.count({ where: { activa: true } }),
  ]);
  if (!e) redirect("/login");
  const admin = s.rol === "ADMIN";
  const exceso = excesoPlan(e.plan, tecnicos, piscinas);
  const coords = e.latitud != null && e.longitud != null ? `${e.latitud.toFixed(6)}, ${e.longitud.toFixed(6)}` : "";
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Empresa</h1>
          <p className="suave">Tus datos (salen en partes, avisos y facturas) y el punto de salida de las rutas.</p>
        </div>
      </div>
      <Mensaje {...p} />
      <div className="columna-lateral">
        <form action={guardarEmpresa} className="tarjeta">
          <fieldset disabled={!admin}>
            <legend>Datos fiscales</legend>
            <div className="rejilla">
              <label>Nombre o razón social<input name="razonSocial" defaultValue={e.razonSocial} required /></label>
              <label>NIF<input name="nif" defaultValue={e.nif} required /></label>
              <label>Teléfono<input name="telefono" type="tel" defaultValue={e.telefono ?? ""} /></label>
              <label>Email<input name="email" type="email" defaultValue={e.email ?? ""} /></label>
            </div>
          </fieldset>
          <fieldset disabled={!admin}>
            <legend>Dirección y base de las rutas</legend>
            <div className="rejilla">
              <label className="ancho">Dirección<input name="direccion" defaultValue={e.direccion} required /></label>
              <Direccion nombres={{ cp: "codigoPostal", municipio: "municipio", provincia: "provincia" }} valores={{ cp: e.codigoPostal, municipio: e.municipio, provincia: e.provincia }} provinciaObligatoria />
              <label className="ancho">Coordenadas del almacén o base <span className="ayuda">(opcional: si no, se usa la dirección de arriba)</span>
                <input name="coordenadas" defaultValue={coords} placeholder="41.979400, 2.821400" inputMode="decimal" />
              </label>
            </div>
          </fieldset>
          {admin ? <div className="acciones"><button type="submit">Guardar</button></div> : <p className="suave">Solo la administración puede cambiar estos datos.</p>}
        </form>
        <div>
          <section className="tarjeta">
            <h2>Plan</h2>
            <p style={{ marginBottom: 4 }}><strong>{PLANES[e.plan].nombre}</strong> · {euros(PLANES[e.plan].precio)}/mes + IVA</p>
            <p className="suave pequeno">{PLANES[e.plan].resumen}</p>
            {a.tipo === "prueba" && <p className="etiqueta marca">Prueba gratis hasta el {verFecha(a.hasta, false)}</p>}
            {a.tipo === "libre" && <p className="etiqueta ok">Sin límite (empresa propia)</p>}
            <p className="suave pequeno" style={{ marginTop: 12 }}>Ahora: {tecnicos} {tecnicos === 1 ? "técnico" : "técnicos"} y {piscinas} {piscinas === 1 ? "piscina activa" : "piscinas activas"}.</p>
            {exceso && a.tipo !== "libre" && <p className="mensaje aviso pequeno">{exceso} {admin && <Link href="/suscripcion">Ver planes</Link>}</p>}
          </section>
          {e.latitud != null && e.longitud != null && <MapaRuta puntos={[]} base={{ lat: e.latitud, lng: e.longitud }} bajo />}
        </div>
      </div>
    </>
  );
}

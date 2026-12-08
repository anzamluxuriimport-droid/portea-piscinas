import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { opc, txt } from "@/lib/formularios";
import { Mensaje, conMensaje, type ParamsMensaje } from "@/components/Mensaje";
import { Icono } from "@/components/Iconos";

export const metadata: Metadata = { title: "Técnicos" };

/** Colores para distinguir las rutas en el mapa (el primero, el naranja Portea). */
const COLORES = ["#EE6A1F", "#0E7490", "#7C3AED", "#15803D", "#DB2777", "#B45309", "#2563EB", "#475569"];

async function guardarTecnico(fd: FormData) {
  "use server";
  await requerir(...OFICINA);
  const id = opc(fd, "id");
  const color = /^#[0-9a-f]{6}$/i.test(txt(fd, "color")) ? txt(fd, "color") : COLORES[0];
  const datos = { nombre: txt(fd, "nombre"), telefono: opc(fd, "telefono"), color };
  if (!datos.nombre) redirect(conMensaje("/tecnicos", "error", "Escribe el nombre del técnico"));
  if (id) await db.tecnico.update({ where: { id }, data: datos });
  else await db.tecnico.create({ data: datos });
  revalidatePath("/tecnicos");
  redirect(conMensaje("/tecnicos", "ok", "Técnico guardado"));
}

async function cambiarActivo(fd: FormData) {
  "use server";
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const activo = fd.get("activo") === "1";
  if (!activo) {
    const visitas = await db.paradaRuta.count({ where: { tecnicoId: id } });
    if (visitas) redirect(conMensaje("/tecnicos", "error", `Tiene ${visitas} visitas en sus rutas. Pásalas a otro técnico en Rutas antes de darle de baja.`));
  }
  await db.tecnico.update({ where: { id }, data: { activo } });
  revalidatePath("/tecnicos");
  redirect(conMensaje("/tecnicos", "ok", activo ? "Técnico reactivado" : "Técnico dado de baja"));
}

export default async function Tecnicos({ searchParams }: { searchParams: Promise<ParamsMensaje & { editar?: string }> }) {
  const s = await requerir(...OFICINA);
  const p = await searchParams;
  const tecnicos = await db.tecnico.findMany({
    orderBy: [{ activo: "desc" }, { nombre: "asc" }],
    include: { usuario: { select: { email: true, activo: true } }, _count: { select: { paradas: true } } },
  });
  const t = tecnicos.find((x) => x.id === p.editar);
  const siguienteColor = COLORES[tecnicos.length % COLORES.length];
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Técnicos</h1>
          <p className="suave">Quienes hacen las visitas. Con usuario, ven su ruta del día en el móvil.</p>
        </div>
      </div>
      <Mensaje {...p} />
      <div className="columna-lateral">
        <div className="tabla" style={{ marginBottom: 0 }}>
          <table>
            <thead><tr><th>Técnico</th><th className="ocultar-movil">Teléfono</th><th className="ocultar-movil">App</th><th className="num">Visitas/sem.</th><th></th></tr></thead>
            <tbody>
              {tecnicos.map((x) => (
                <tr key={x.id} style={x.activo ? undefined : { opacity: 0.55 }}>
                  <td>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 10, fontWeight: 600 }}>
                      <span className="punto" style={{ background: x.color, width: 12, height: 12 }} />{x.nombre}
                    </span>
                    {!x.activo && <> <span className="etiqueta">De baja</span></>}
                  </td>
                  <td className="ocultar-movil">{x.telefono}</td>
                  <td className="ocultar-movil">
                    {x.usuario ? <span className="etiqueta ok" title={x.usuario.email}>Con acceso</span> : s.rol === "ADMIN" ? <Link className="pequeno" href={`/usuarios?tecnico=${x.id}`}>Darle acceso</Link> : <span className="suave pequeno">Sin acceso</span>}
                  </td>
                  <td className="num">{x._count.paradas}</td>
                  <td className="num">
                    <Link className="pequeno" href={`/tecnicos?editar=${x.id}`}>Editar</Link>
                    {" · "}
                    <form action={cambiarActivo} className="en-linea">
                      <input type="hidden" name="id" value={x.id} />
                      <input type="hidden" name="activo" value={x.activo ? "0" : "1"} />
                      <button className="enlace pequeno" type="submit">{x.activo ? "Dar de baja" : "Reactivar"}</button>
                    </form>
                  </td>
                </tr>
              ))}
              {!tecnicos.length && <tr><td colSpan={5} className="vacio"><strong>Aún no hay técnicos</strong>Da de alta el primero con el formulario.</td></tr>}
            </tbody>
          </table>
        </div>
        <form action={guardarTecnico} className="tarjeta" key={t?.id ?? "nuevo"}>
          <h2>{t ? "Editar técnico" : "Nuevo técnico"}</h2>
          {t && <input type="hidden" name="id" value={t.id} />}
          <div className="rejilla" style={{ gridTemplateColumns: "1fr" }}>
            <label>Nombre<input name="nombre" defaultValue={t?.nombre} required /></label>
            <label>Teléfono<input name="telefono" type="tel" defaultValue={t?.telefono ?? ""} /></label>
            <label>Color en el mapa
              <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input name="color" type="color" defaultValue={t?.color ?? siguienteColor} />
                <span className="ayuda">Para distinguir sus rutas.</span>
              </span>
            </label>
          </div>
          <div className="acciones">
            <button type="submit">{t ? "Guardar" : <><Icono.mas /> Añadir técnico</>}</button>
            {t && <Link className="boton secundario" href="/tecnicos">Cancelar</Link>}
          </div>
        </form>
      </div>
    </>
  );
}

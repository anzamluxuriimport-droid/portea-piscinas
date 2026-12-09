import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hashPassword, requerir } from "@/lib/auth";
import { opc, txt, verFecha } from "@/lib/formularios";
import { emailValido } from "@/lib/piscinas";
import { Mensaje, conMensaje, type ParamsMensaje } from "@/components/Mensaje";
import type { Rol } from "@/generated/prisma/enums";
import { esDemo } from "@/lib/empresa/es-demo";

export const metadata: Metadata = { title: "Usuarios" };

const ROLES: Record<Rol, string> = {
  ADMIN: "Administración (todo)",
  OFICINA: "Oficina (clientes, piscinas y rutas)",
  TECNICO: "Técnico (solo su ruta, en el móvil)",
};

async function crearUsuario(fd: FormData) {
  "use server";
  const sesion = await requerir("ADMIN");
  if (await esDemo(sesion.empresaId)) redirect(conMensaje("/usuarios", "error", "En la demo no se pueden crear usuarios"));
  const email = txt(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const rol = (txt(fd, "rol") in ROLES ? txt(fd, "rol") : "TECNICO") as Rol;
  const tecnicoId = opc(fd, "tecnicoId");
  const volver = "/usuarios";
  if (!txt(fd, "nombre")) redirect(conMensaje(volver, "error", "Escribe el nombre"));
  if (!emailValido(email)) redirect(conMensaje(volver, "error", "Revisa el email"));
  if (password.length < 10) redirect(conMensaje(volver, "error", "La contraseña debe tener al menos 10 caracteres"));
  if (rol === "TECNICO" && !tecnicoId) redirect(conMensaje(volver, "error", "Un usuario técnico tiene que estar enlazado a su ficha de técnico"));
  try {
    await db.usuario.create({ data: { nombre: txt(fd, "nombre"), email, rol, passwordHash: await hashPassword(password), tecnicoId } });
  } catch (e) {
    const codigo = (e as { code?: string }).code;
    if (codigo === "P2002") redirect(conMensaje(volver, "error", "Ese email ya tiene usuario, o ese técnico ya tiene acceso"));
    throw e;
  }
  revalidatePath("/usuarios");
  redirect(conMensaje(volver, "ok", `Usuario creado. Pásale su email y contraseña: entra en ${process.env.APP_URL ?? "la app"} desde el móvil.`));
}

async function cambiarUsuario(fd: FormData) {
  "use server";
  const s = await requerir("ADMIN");
  if (await esDemo(s.empresaId)) redirect(conMensaje("/usuarios", "error", "En la demo no se pueden cambiar usuarios"));
  const id = txt(fd, "id");
  if (id === s.id) redirect(conMensaje("/usuarios", "error", "No puedes darte de baja ni cambiar tu propia contraseña aquí"));
  const password = String(fd.get("password") ?? "");
  if (fd.get("accion") === "password") {
    if (password.length < 10) redirect(conMensaje("/usuarios", "error", "La contraseña debe tener al menos 10 caracteres"));
    await db.usuario.update({ where: { id }, data: { passwordHash: await hashPassword(password) } });
    redirect(conMensaje("/usuarios", "ok", "Contraseña cambiada"));
  }
  const activo = fd.get("activo") === "1";
  await db.usuario.update({ where: { id }, data: { activo } });
  revalidatePath("/usuarios");
  redirect(conMensaje("/usuarios", "ok", activo ? "Usuario reactivado" : "Usuario dado de baja: ya no puede entrar"));
}

export default async function Usuarios({ searchParams }: { searchParams: Promise<ParamsMensaje & { tecnico?: string }> }) {
  const s = await requerir("ADMIN");
  const p = await searchParams;
  const [usuarios, tecnicosSinUsuario] = await Promise.all([
    db.usuario.findMany({ orderBy: [{ activo: "desc" }, { nombre: "asc" }], include: { tecnico: { select: { nombre: true } } } }),
    db.tecnico.findMany({ where: { activo: true, usuario: null }, orderBy: { nombre: "asc" } }),
  ]);
  const tecnico = tecnicosSinUsuario.find((t) => t.id === p.tecnico);
  return (
    <>
      <div className="cabecera">
        <div>
          <h1>Usuarios</h1>
          <p className="suave">Quién entra en la app de tu empresa y qué puede hacer.</p>
        </div>
      </div>
      <Mensaje {...p} />
      <div className="columna-lateral">
        <div className="tabla" style={{ marginBottom: 0 }}>
          <table>
            <thead><tr><th>Usuario</th><th className="ocultar-movil">Rol</th><th className="ocultar-movil">Último acceso</th><th></th></tr></thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id} style={u.activo ? undefined : { opacity: 0.55 }}>
                  <td>
                    <strong>{u.nombre}</strong> {!u.activo && <span className="etiqueta">De baja</span>}
                    <div className="suave pequeno">{u.email}{u.tecnico ? ` · técnico: ${u.tecnico.nombre}` : ""}</div>
                  </td>
                  <td className="ocultar-movil">{ROLES[u.rol].split(" (")[0]}</td>
                  <td className="ocultar-movil suave">{verFecha(u.ultimoAcceso) || "Nunca"}</td>
                  <td className="num">
                    {u.id !== s.id && (
                      <details>
                        <summary className="pequeno" style={{ cursor: "pointer", color: "var(--marca-oscura)" }}>Cambiar</summary>
                        <form action={cambiarUsuario} style={{ display: "flex", gap: 6, marginTop: 8 }}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="accion" value="password" />
                          <input name="password" type="password" minLength={10} placeholder="Contraseña nueva" autoComplete="new-password" required style={{ minHeight: 34, padding: "4px 10px" }} />
                          <button className="secundario pequeno" type="submit">Cambiar</button>
                        </form>
                        <form action={cambiarUsuario} style={{ marginTop: 6 }}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="activo" value={u.activo ? "0" : "1"} />
                          <button className={u.activo ? "peligro pequeno" : "secundario pequeno"} type="submit">{u.activo ? "Dar de baja" : "Reactivar"}</button>
                        </form>
                      </details>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form action={crearUsuario} className="tarjeta">
          <h2>Nuevo usuario</h2>
          <div className="rejilla" style={{ gridTemplateColumns: "1fr" }}>
            <label>Nombre<input name="nombre" defaultValue={tecnico?.nombre} required /></label>
            <label>Email<input name="email" type="email" autoComplete="off" required /></label>
            <label>Contraseña inicial (mín. 10)<input name="password" type="text" minLength={10} autoComplete="new-password" required /></label>
            <label>Rol
              <select name="rol" defaultValue={tecnico ? "TECNICO" : "OFICINA"}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Es el técnico <span className="ayuda">(para ver su ruta)</span>
              <select name="tecnicoId" defaultValue={tecnico?.id ?? ""}>
                <option value="">— No hace visitas —</option>
                {tecnicosSinUsuario.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
              </select>
            </label>
          </div>
          <div className="acciones"><button type="submit">Crear usuario</button></div>
        </form>
      </div>
    </>
  );
}

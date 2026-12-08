import { redirect } from "next/navigation";
import { dbGlobal } from "@/lib/db";
import { empresaPlataforma } from "@/lib/config";
import { hashPassword, iniciarSesion } from "@/lib/auth";
import { txt } from "@/lib/formularios";
import { Marca } from "@/components/Marca";
import { PRODUCTOS_HABITUALES } from "@/lib/visitas/productos-habituales";

export const dynamic = "force-dynamic";

/** Solo funciona mientras no exista ningún usuario en toda la app: crea el primer administrador de la empresa propia. */
async function crearAdmin(fd: FormData) {
  "use server";
  const email = txt(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (password.length < 10) redirect("/configuracion-inicial?error=1");
  const creado = await dbGlobal.$transaction(async (tx) => {
    if ((await tx.usuario.count()) > 0) return false;
    const empresaId = empresaPlataforma();
    // la empresa propia (sin fecha de fin de prueba: sin límite); sus datos se rellenan en «Empresa»
    await tx.empresa.upsert({
      where: { id: empresaId },
      create: { id: empresaId, razonSocial: "", nif: "", direccion: "", codigoPostal: "", municipio: "", provincia: "" },
      update: {},
    });
    await tx.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"Empresa"', 'id'), GREATEST((SELECT MAX(id) FROM "Empresa"), 1))`);
    if ((await tx.producto.count({ where: { empresaId } })) === 0)
      await tx.producto.createMany({ data: PRODUCTOS_HABITUALES.map((x) => ({ empresaId, nombre: x.nombre, unidad: x.unidad })) });
    await tx.usuario.create({
      data: { empresaId, email, nombre: txt(fd, "nombre") || "Administración", rol: "ADMIN", passwordHash: await hashPassword(password) },
    });
    return true;
  }, { isolationLevel: "Serializable" });
  if (!creado) redirect("/login");
  await iniciarSesion(email, password);
  redirect("/empresa");
}

export default async function ConfiguracionInicial({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await dbGlobal.usuario.count()) > 0) redirect("/login");
  const { error } = await searchParams;
  return (
    <main className="acceso">
      <div className="tarjeta">
        <Marca />
        <h1>Primer usuario</h1>
        <p className="suave">Crea el administrador de la empresa propia. Esta página desaparece en cuanto exista un usuario.</p>
        {error && <p className="mensaje error">La contraseña debe tener al menos 10 caracteres.</p>}
        <form action={crearAdmin} className="rejilla" style={{ gridTemplateColumns: "1fr" }}>
          <label>Nombre<input name="nombre" required /></label>
          <label>Email<input name="email" type="email" autoComplete="username" required /></label>
          <label>Contraseña (mín. 10)<input name="password" type="password" minLength={10} autoComplete="new-password" required /></label>
          <button type="submit">Crear administrador</button>
        </form>
      </div>
    </main>
  );
}

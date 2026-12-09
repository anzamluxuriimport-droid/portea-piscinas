import { PRODUCTOS_HABITUALES } from "@/lib/visitas/productos-habituales";
import "server-only";
import { dbGlobal } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { nifValido } from "@/lib/formularios";
import { emailValido } from "@/lib/piscinas";
import { finPrueba, type Plan } from "./suscripcion";
import { VERSION_LEGAL } from "@/lib/legal";

export class ErrorAlta extends Error {}

export type DatosAlta = {
  razonSocial: string;
  nif: string;
  direccion: string;
  codigoPostal: string;
  municipio: string;
  provincia: string;
  telefono: string | null;
  plan: Plan;
  nombre: string;
  email: string;
  password: string;
  /** El nombre de la persona también es el de un técnico (autónomos que hacen ellos mismos las visitas). */
  tambienTecnico: boolean;
  /** Ha aceptado las condiciones generales y el contrato de encargo del tratamiento. */
  aceptaCondiciones: boolean;
};

/** Comprueba los datos del alta. Devuelve el primer problema o null. */
export function problemaAlta(d: DatosAlta): string | null {
  if (!d.razonSocial || !d.direccion || !d.codigoPostal || !d.municipio || !d.provincia) return "Rellena los datos de la empresa";
  if (!nifValido(d.nif)) return "El NIF no es válido";
  if (!d.nombre) return "Escribe tu nombre";
  if (!emailValido(d.email)) return "Revisa el email";
  if (d.password.length < 10) return "La contraseña debe tener al menos 10 caracteres";
  if (!d.aceptaCondiciones) return "Para darte de alta tienes que aceptar las condiciones y el encargo del tratamiento";
  return null;
}

/**
 * Da de alta una empresa (o autónomo) con su administrador y 30 días de prueba gratis, sin tarjeta.
 * Un NIF y un email solo pueden darse de alta una vez.
 */
export async function altaEmpresa(d: DatosAlta, ahora = new Date()) {
  const problema = problemaAlta(d);
  if (problema) throw new ErrorAlta(problema);
  const nif = d.nif.toUpperCase().replace(/[\s-]/g, "");
  const email = d.email.toLowerCase().trim();
  const passwordHash = await hashPassword(d.password);
  return dbGlobal.$transaction(
    async (tx) => {
      // límite de altas para frenar robots: 20 por hora en toda la app
      const recientes = await tx.empresa.count({ where: { createdAt: { gte: new Date(ahora.getTime() - 3_600_000) } } });
      if (recientes >= 20) throw new ErrorAlta("Ahora mismo no podemos dar más altas. Prueba dentro de un rato o escríbenos.");
      if (await tx.empresa.findFirst({ where: { nif: { equals: nif, mode: "insensitive" } } }))
        throw new ErrorAlta("Esta empresa ya está dada de alta. Si no tienes acceso, escríbenos.");
      if (await tx.usuario.findUnique({ where: { email } })) throw new ErrorAlta("Ese email ya tiene usuario. Entra con él o usa otro.");
      const empresa = await tx.empresa.create({
        data: {
          razonSocial: d.razonSocial,
          nif,
          direccion: d.direccion,
          codigoPostal: d.codigoPostal,
          municipio: d.municipio,
          provincia: d.provincia,
          telefono: d.telefono,
          email,
          plan: d.plan,
          pruebaHasta: finPrueba(ahora),
          condicionesAceptadasEn: ahora,
          condicionesVersion: VERSION_LEGAL,
          encargoAceptadoEn: ahora,
          encargoVersion: VERSION_LEGAL,
        },
      });
      const tecnico = d.tambienTecnico
        ? await tx.tecnico.create({ data: { empresaId: empresa.id, nombre: d.nombre, telefono: d.telefono } })
        : null;
      await tx.producto.createMany({ data: PRODUCTOS_HABITUALES.map((x) => ({ empresaId: empresa.id, nombre: x.nombre, unidad: x.unidad })) });
      const usuario = await tx.usuario.create({
        data: { empresaId: empresa.id, email, nombre: d.nombre, rol: "ADMIN", passwordHash, tecnicoId: tecnico?.id ?? null },
      });
      return { empresa, usuario };
    },
    { isolationLevel: "Serializable" },
  );
}

"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { OFICINA, requerir } from "@/lib/auth";
import { nifValido, opc, txt, ibanValido } from "@/lib/formularios";
import { emailValido, TIPOS_CLIENTE, CANALES_AVISO } from "@/lib/piscinas";
import { conMensaje } from "@/components/Mensaje";
import type { CanalAviso, TipoCliente } from "@/generated/prisma/enums";

function datosCliente(fd: FormData) {
  const tipo = txt(fd, "tipo") as TipoCliente;
  const avisoPor = txt(fd, "avisoPor") as CanalAviso;
  return {
    tipo: tipo in TIPOS_CLIENTE ? tipo : "PARTICULAR",
    nombre: txt(fd, "nombre"),
    nif: opc(fd, "nif")?.toUpperCase().replace(/[\s-]/g, "") ?? null,
    contacto: opc(fd, "contacto"),
    telefono: opc(fd, "telefono"),
    email: opc(fd, "email")?.toLowerCase() ?? null,
    avisoPor: avisoPor in CANALES_AVISO ? avisoPor : "WHATSAPP",
    direccion: opc(fd, "direccion"),
    codigoPostal: opc(fd, "codigoPostal"),
    municipio: opc(fd, "municipio"),
    provincia: opc(fd, "provincia"),
    notas: opc(fd, "notas"),
    formaPago: opc(fd, "formaPago"),
    iban: opc(fd, "iban")?.toUpperCase().replace(/\s+/g, "") ?? null,
  } as const;
}

function problema(d: ReturnType<typeof datosCliente>) {
  if (!d.nombre) return "Escribe el nombre del cliente";
  if (d.nif && !nifValido(d.nif)) return "El NIF no es válido";
  if (d.email && !emailValido(d.email)) return "Revisa el email";
  if (d.iban && !ibanValido(d.iban)) return "El IBAN no es válido";
  if (d.avisoPor === "WHATSAPP" && !d.telefono) return "Para avisar por WhatsApp hace falta el teléfono (o elige otro canal)";
  if (d.avisoPor === "EMAIL" && !d.email) return "Para avisar por correo hace falta el email (o elige otro canal)";
  return null;
}

export async function crearCliente(fd: FormData) {
  await requerir(...OFICINA);
  const d = datosCliente(fd);
  const p = problema(d);
  if (p) redirect(conMensaje("/clientes/nuevo", "error", p));
  const c = await db.cliente.create({ data: d });
  revalidatePath("/clientes");
  // lo normal es dar de alta su piscina justo después
  redirect(`/piscinas/nueva?cliente=${c.id}&ok=${encodeURIComponent("Cliente guardado. Ahora, su piscina.")}`);
}

export async function guardarCliente(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const d = datosCliente(fd);
  const p = problema(d);
  if (p) redirect(conMensaje(`/clientes/${id}?editar=1`, "error", p));
  await db.cliente.update({ where: { id }, data: d });
  revalidatePath("/clientes");
  redirect(conMensaje(`/clientes/${id}`, "ok", "Cliente guardado"));
}

/** Dar de baja (no se borra: sus visitas y facturas deben seguir). Sus piscinas también se dan de baja y salen de las rutas. */
export async function bajaCliente(fd: FormData) {
  await requerir(...OFICINA);
  const id = txt(fd, "id");
  const activo = fd.get("activo") === "1";
  await db.$transaction(async (tx) => {
    await tx.cliente.update({ where: { id }, data: { activo } });
    if (!activo) {
      const piscinas = await tx.piscina.findMany({ where: { clienteId: id }, select: { id: true } });
      await tx.piscina.updateMany({ where: { clienteId: id }, data: { activa: false } });
      await tx.paradaRuta.deleteMany({ where: { piscinaId: { in: piscinas.map((p) => p.id) } } });
    }
  });
  revalidatePath("/clientes");
  redirect(conMensaje(`/clientes/${id}`, "ok", activo ? "Cliente reactivado" : "Cliente dado de baja. Sus piscinas han salido de las rutas."));
}

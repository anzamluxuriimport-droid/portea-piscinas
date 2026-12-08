/**
 * Datos de ejemplo para enseñar la app o probarla en local: una empresa de mantenimiento de piscinas de la costa de Girona
 * con 2 técnicos, clientes inventados, sus piscinas y las rutas de la semana.
 *
 *   ADMIN_EMAIL=demo@portealabs.com ADMIN_PASSWORD='contraseña-larga' npm run db:seed
 *
 * Crea la empresa si el email no existe; si existe, añade los datos de ejemplo a su empresa (solo si aún no tiene clientes).
 */
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { urlBaseDatos } from "../src/lib/config";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: urlBaseDatos() }) });

import { CLIENTES, PISCINAS } from "../src/lib/empresa/datos-demo";

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "demo@portealabs.com").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  let usuario = await db.usuario.findUnique({ where: { email } });
  if (!usuario) {
    if (password.length < 10) throw new Error("Pon ADMIN_PASSWORD (mínimo 10 caracteres) para crear la empresa de ejemplo");
    const empresa = await db.empresa.create({
      data: {
        razonSocial: "Piscines Costa Brava SL (ejemplo)", nif: "B17000006", direccion: "Carrer Indústria 4", codigoPostal: "17250",
        municipio: "Castell-Platja d'Aro", provincia: "Girona", telefono: "972 000 000", email, latitud: 41.8236, longitud: 3.0472,
        plan: "EQUIPO", pruebaHasta: new Date(Date.now() + 30 * 86_400_000),
      },
    });
    usuario = await db.usuario.create({ data: { empresaId: empresa.id, email, nombre: "Danilo", rol: "ADMIN", passwordHash: await bcrypt.hash(password, 12) } });
  }
  const empresaId = usuario.empresaId;
  if (await db.cliente.count({ where: { empresaId } })) {
    console.log("La empresa ya tiene clientes: no se cargan datos de ejemplo.");
    return;
  }
  const tecnicos = [
    await db.tecnico.create({ data: { empresaId, nombre: "Marc Vidal", telefono: "611 000 111", color: "#EE6A1F" } }),
    await db.tecnico.create({ data: { empresaId, nombre: "Laia Costa", telefono: "622 000 222", color: "#0E7490" } }),
  ];
  const clientes = [];
  for (const c of CLIENTES) clientes.push(await db.cliente.create({ data: { empresaId, ...c } as never }));
  const orden = new Map<string, number>();
  for (const [ci, nombre, tipo, direccion, cp, municipio, lat, lng, m3, tratamiento, cuota, acceso, dias] of PISCINAS) {
    const p = await db.piscina.create({
      data: {
        empresaId, clienteId: clientes[ci].id, nombre, tipo: tipo as never, direccion, codigoPostal: cp, municipio, provincia: "Girona",
        latitud: lat, longitud: lng, volumenM3: m3, tratamiento: tratamiento as never, precioMensual: cuota, acceso,
        equipo: m3 > 100 ? "Filtro de arena 900 mm ×2, bombas 3 CV, dosificador automático de cloro y pH" : "Filtro de arena 500 mm, bomba 1 CV",
      },
    });
    for (const [t, dia] of dias) {
      const k = `${t}-${dia}`;
      orden.set(k, (orden.get(k) ?? 0) + 1);
      await db.paradaRuta.create({ data: { empresaId, piscinaId: p.id, tecnicoId: tecnicos[t].id, diaSemana: dia, orden: orden.get(k)! } });
    }
  }
  console.log(`Datos de ejemplo cargados en la empresa ${empresaId} (${email}).`);
}

main().finally(() => db.$disconnect());

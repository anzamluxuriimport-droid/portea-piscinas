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

const CLIENTES = [
  { nombre: "Joan Puig i Serra", tipo: "PARTICULAR", telefono: "612 345 678", avisoPor: "WHATSAPP" },
  { nombre: "Comunitat Les Dunes", tipo: "COMUNIDAD", contacto: "Finques Costa Brava (Marta)", telefono: "972 111 222", email: "administracio@example.com", avisoPor: "EMAIL" },
  { nombre: "Hotel Mar Blau", tipo: "HOTEL", contacto: "Jordi, mantenimiento", telefono: "972 333 444", email: "manteniment@example.com", avisoPor: "EMAIL" },
  { nombre: "Anna Ferrer", tipo: "PARTICULAR", telefono: "633 222 111", avisoPor: "WHATSAPP" },
  { nombre: "Klaus Becker", tipo: "PARTICULAR", telefono: "+49 151 2345 6789", email: "k.becker@example.com", avisoPor: "EMAIL" },
  { nombre: "Comunidad Residencial Cala Rovira", tipo: "COMUNIDAD", contacto: "Presidente: Pere", telefono: "655 444 333", avisoPor: "WHATSAPP" },
  { nombre: "Càmping Els Pins", tipo: "HOTEL", contacto: "Recepción", telefono: "972 555 666", avisoPor: "EMAIL", email: "info@example.com" },
  { nombre: "Laura Soler", tipo: "PARTICULAR", telefono: "699 888 777", avisoPor: "WHATSAPP" },
] as const;

// [cliente, nombre, tipo, dirección, cp, municipio, lat, lng, m³, tratamiento, cuota, acceso, días por técnico (0 = Marc, 1 = Laia)]
const PISCINAS: [number, string, string, string, string, string, number, number, number, string, number, string | null, [number, number][]][] = [
  [0, "Casa Puig", "PRIVADA", "Carrer del Pi 12", "17250", "Platja d'Aro", 41.8178, 3.0601, 45, "SAL", 85, "Llave en el buzón. Perro (Rocky), tranquilo.", [[0, 1], [0, 4]]],
  [1, "Les Dunes – grande", "COMUNITARIA", "Avinguda de s'Agaró 40", "17250", "Platja d'Aro", 41.8131, 3.0547, 180, "CLORO", 260, "Código puerta 4821", [[0, 1], [0, 3], [0, 5]]],
  [1, "Les Dunes – infantil", "COMUNITARIA", "Avinguda de s'Agaró 40", "17250", "Platja d'Aro", 41.8133, 3.055, 12, "CLORO", 60, "Código puerta 4821", [[0, 1], [0, 3], [0, 5]]],
  [2, "Hotel Mar Blau", "HOTEL", "Passeig del Mar 8", "17230", "Palamós", 41.8462, 3.1297, 320, "CLORO", 540, "Entrar por la puerta de servicio. Preguntar por Jordi.", [[1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6]]],
  [3, "Casa Ferrer", "PRIVADA", "Carrer de la Riera 5", "17210", "Calella de Palafrugell", 41.8853, 3.1806, 38, "CLORO", 75, null, [[1, 2]]],
  [4, "Villa Becker", "PRIVADA", "Urbanització Mas Pinell 22", "17255", "Begur", 41.9551, 3.2066, 60, "SAL", 110, "Llave en caja de seguridad, código 0909", [[1, 2], [1, 5]]],
  [5, "Cala Rovira", "COMUNITARIA", "Carrer de Cala Rovira 3", "17220", "Sant Feliu de Guíxols", 41.7866, 3.0391, 150, "CLORO", 230, "Pedir llave al conserje", [[0, 2], [0, 5]]],
  [6, "Càmping Els Pins – principal", "HOTEL", "Carretera de Palamós km 2", "17251", "Calonge", 41.8384, 3.0817, 260, "CLORO", 420, null, [[1, 1], [1, 4]]],
  [7, "Casa Soler", "PRIVADA", "Carrer de les Roses 17", "17252", "Sant Antoni de Calonge", 41.8471, 3.1012, 32, "OXIGENO", 70, "Avisar por WhatsApp 10 min antes", [[0, 4]]],
  [3, "Casa Ferrer – jacuzzi", "PRIVADA", "Carrer de la Riera 5", "17210", "Calella de Palafrugell", 41.8853, 3.1806, 2, "BROMO", 25, null, []],
];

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

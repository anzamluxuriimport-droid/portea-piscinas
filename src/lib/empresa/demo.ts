import "server-only";
import { randomBytes } from "node:crypto";
import { dbGlobal } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { PRODUCTOS_HABITUALES } from "@/lib/visitas/productos-habituales";
import { evaluar, type Valores } from "@/lib/visitas/calidad-agua";
import { tokenPublico } from "@/lib/visitas/fotos";
import { CLIENTES, EMPRESA_DEMO, PISCINAS, TECNICOS_DEMO } from "./datos-demo";

export { ErrorDemo } from "./demo-error";
import { ErrorDemo } from "./demo-error";

/** Lo que dura una demo: luego el acceso caduca. */
export const HORAS_DEMO = 3;
/** Máximo de demos nuevas por hora en toda la app (frena robots). */
const DEMOS_POR_HORA = 60;

const PRECIOS: Record<string, number> = {
  "Cloro granulado rápido (dicloro 55-60 %)": 9.5,
  "Cloro en pastillas lentas (tricloro 250 g)": 2.2,
  "Minorador de pH sólido (bisulfato sódico)": 4.8,
  "Minorador de pH líquido (ácido sulfúrico)": 3.9,
  "Sal para clorador salino (saco 25 kg)": 11.5,
  "Hipoclorito sódico líquido (cloro líquido)": 2.6,
  "Choque de cloro (supercloración)": 10.5,
};
/** Existencias iniciales del almacén de la demo (una por debajo del mínimo para enseñar el aviso). */
const STOCK: [string, number, number][] = [
  ["Cloro granulado rápido (dicloro 55-60 %)", 150, 25],
  ["Cloro en pastillas lentas (tricloro 250 g)", 120, 40],
  ["Minorador de pH sólido (bisulfato sódico)", 6, 10],
  ["Sal para clorador salino (saco 25 kg)", 18, 5],
];

// generador fijo: la demo sale siempre igual
function aleatorio(semilla: number) {
  let s = semilla;
  return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
}

/** Día de la semana en Madrid (1 = lunes … 7 = domingo). */
function diaSemana(d: Date) {
  const n = new Date(d.toLocaleString("en-US", { timeZone: "Europe/Madrid" })).getDay();
  return n === 0 ? 7 : n;
}

/**
 * Crea una empresa de demostración nueva, con datos inventados, y un usuario administrador que caduca en unas horas.
 * Cada visitante tiene la suya: puede tocar lo que quiera sin estropear la de otro.
 */
export async function crearDemo(ahora = new Date(), nombre = "Visitante de la demo") {
  const recientes = await dbGlobal.empresa.count({ where: { demo: true, createdAt: { gte: new Date(ahora.getTime() - 3_600_000) } } });
  if (recientes >= DEMOS_POR_HORA) throw new ErrorDemo("Ahora mismo hay muchas demos abiertas. Prueba dentro de un rato.");
  const caducaEn = new Date(ahora.getTime() + HORAS_DEMO * 3_600_000);
  const passwordHash = await hashPassword(randomBytes(24).toString("base64url"));
  const azar = aleatorio(ahora.getUTCDate() + 7);

  return dbGlobal.$transaction(async (tx) => {
    const empresa = await tx.empresa.create({
      data: { ...EMPRESA_DEMO, email: "demo@portealabs.com", plan: "EQUIPO", demo: true, pruebaHasta: caducaEn },
    });
    const empresaId = empresa.id;
    const tecnicos = await Promise.all(TECNICOS_DEMO.map((t) => tx.tecnico.create({ data: { empresaId, ...t } })));
    const usuario = await tx.usuario.create({
      data: {
        empresaId, email: `demo-${randomBytes(8).toString("hex")}@demo.portealabs.com`, nombre, rol: "ADMIN",
        passwordHash, caducaEn, tecnicoId: tecnicos[0].id,
      },
    });
    const clientes = [];
    for (const c of CLIENTES) clientes.push(await tx.cliente.create({ data: { empresaId, ...c } as never }));

    await tx.producto.createMany({
      data: PRODUCTOS_HABITUALES.map((x) => ({ empresaId, nombre: x.nombre, unidad: x.unidad, precio: PRECIOS[x.nombre] ?? null })),
    });
    const productos = new Map((await tx.producto.findMany({ where: { empresaId } })).map((p) => [p.nombre, p]));
    const inicioStock = new Date(ahora.getTime() - 20 * 86_400_000);
    for (const [nombre, cantidad, minimo] of STOCK) {
      const p = productos.get(nombre)!;
      await tx.producto.update({ where: { id: p.id }, data: { controlStock: true, stockDesde: inicioStock, stockMinimo: minimo } });
      await tx.movimientoStock.create({ data: { empresaId, productoId: p.id, tipo: "ENTRADA", cantidad, nota: "Compra a proveedor (demo)", apuntadoPor: "Demo", fecha: inicioStock } });
    }

    const orden = new Map<string, number>();
    const visitables: { id: string; tratamiento: string; tipo: string; dias: [number, number][] }[] = [];
    for (const [ci, nombre, tipo, direccion, cp, municipio, lat, lng, m3, tratamiento, cuota, acceso, dias] of PISCINAS) {
      const p = await tx.piscina.create({
        data: {
          empresaId, clienteId: clientes[ci].id, nombre, tipo: tipo as never, direccion, codigoPostal: cp, municipio, provincia: "Girona",
          latitud: lat, longitud: lng, volumenM3: m3, tratamiento: tratamiento as never, precioMensual: cuota, acceso,
          equipo: m3 > 100 ? "Filtro de arena 900 mm ×2, bombas 3 CV, dosificador automático de cloro y pH" : "Filtro de arena 500 mm, bomba 1 CV",
        },
      });
      for (const [t, dia] of dias) {
        const k = `${t}-${dia}`;
        orden.set(k, (orden.get(k) ?? 0) + 1);
        await tx.paradaRuta.create({ data: { empresaId, piscinaId: p.id, tecnicoId: tecnicos[t].id, diaSemana: dia, orden: orden.get(k)! } });
      }
      visitables.push({ id: p.id, tratamiento, tipo, dias });
    }

    // partes de visita de los últimos 14 días (sin hoy), en los días de su ruta
    const cloro = productos.get("Cloro granulado rápido (dicloro 55-60 %)")!;
    const ph = productos.get("Minorador de pH sólido (bisulfato sódico)")!;
    for (let atras = 14; atras >= 1; atras--) {
      const dia = new Date(ahora.getTime() - atras * 86_400_000);
      const ds = diaSemana(dia);
      for (const v of visitables) {
        const parada = v.dias.find(([, d]) => d === ds);
        if (!parada) continue;
        const fecha = new Date(dia);
        fecha.setUTCHours(7 + Math.floor(azar() * 6), Math.floor(azar() * 60), 0, 0);
        const malo = azar() < 0.12;
        const valores: Valores = { ph: Math.round((7.2 + azar() * 0.4 + (malo ? 0.6 : 0)) * 10) / 10, temperatura: Math.round(20 + azar() * 6), transparente: true };
        if (v.tratamiento === "BROMO") valores.bromo = Math.round((3 + azar() * 2) * 10) / 10;
        else if (v.tratamiento === "OXIGENO") valores.redox = Math.round(700 + azar() * 80);
        else { valores.cloroLibre = Math.round((malo && azar() < 0.5 ? 0.3 : 0.8 + azar() * 0.8) * 10) / 10; valores.cloroCombinado = 0.2; }
        const avisos = evaluar(valores);
        const gasto = [{ p: cloro, c: Math.round((0.5 + azar() * 1.5) * 10) / 10 }, ...(valores.ph! > 7.6 ? [{ p: ph, c: 1 }] : [])];
        await tx.visita.create({
          data: {
            empresaId, piscinaId: v.id, tecnicoId: tecnicos[parada[0]].id, creadoPorId: usuario.id, fecha, token: tokenPublico(),
            cloroLibre: valores.cloroLibre ?? null, cloroCombinado: valores.cloroCombinado ?? null, bromo: valores.bromo ?? null,
            redox: valores.redox ?? null, ph: valores.ph, temperatura: valores.temperatura, transparente: true,
            tareas: ["SKIMMERS", "PREFILTRO", "SUPERFICIE", ...(azar() < 0.5 ? ["CEPILLADO", "FONDO"] : ["LINEA_AGUA"])],
            fueraDeRango: avisos.length > 0, cierre: avisos.some((a) => a.estado === "cierre"),
            medidasCorrectoras: avisos.length ? "Se ajusta la dosificación y se vuelve a medir en la próxima visita." : null,
            productos: { create: gasto.map((g) => ({ productoId: g.p.id, cantidad: g.c, precio: g.p.precio, ivaPct: g.p.ivaPct, facturable: g.p.facturable })) },
          },
        });
      }
    }
    return usuario;
  }, { timeout: 60_000, maxWait: 10_000 });
}

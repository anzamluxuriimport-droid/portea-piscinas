import "server-only";
import { db, type Tx } from "@/lib/db";
import { empresaActual } from "@/lib/empresa/contexto";
import { guardar, leer } from "@/lib/storage";
import { fechaMadrid, nifValido } from "@/lib/formularios";
import { calcularTotales, centDe, decimalAeat, importeLinea, LIMITE_SIMPLIFICADA_CENT, limitesPeriodo, nombrePeriodo, type Totales } from "./importes";
import {
  fechaAeat,
  fechaHoraHuso,
  huellaAlta,
  huellaAnulacion,
  ID_SISTEMA,
  NOMBRE_SISTEMA,
  urlQr,
  VERSION_SISTEMA,
  xmlAlta,
  xmlAnulacion,
  type RegistroAnterior,
  type SistemaInformatico,
} from "./verifactu";
import { generarPdfFactura, type DatosPdfFactura } from "./pdf";

/**
 * Facturas de las empresas de mantenimiento a sus clientes:
 * borrador mensual (cuotas + productos), emisión con número correlativo, registro Verifactu encadenado y PDF con QR,
 * anulación con registro y rectificativas por diferencias.
 */

export class ErrorFactura extends Error {}

const BLOQUEO_CADENA = 70_271_008;

async function bloquear(tx: Tx) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(${BLOQUEO_CADENA}::int, ${await empresaActual()}::int)::text AS ok`;
}

async function registroAnterior(tx: Tx): Promise<{ secuencia: number; anterior: RegistroAnterior }> {
  const u = await tx.registroVerifactu.findFirst({ orderBy: { secuencia: "desc" } });
  if (!u) return { secuencia: 1, anterior: null };
  return { secuencia: u.secuencia + 1, anterior: { idEmisor: u.idEmisor, numSerie: u.numSerie, fechaExpedicion: u.fechaExpedicion, huella: u.huella } };
}

/** Productor del sistema informático: PORTEA LABS SL (programa usado por varias empresas). */
function sistemaInformatico(): SistemaInformatico {
  return {
    nombreRazon: process.env.PRODUCTOR_SIF_NOMBRE ?? "PORTEA LABS SL",
    nif: process.env.PRODUCTOR_SIF_NIF ?? "B32570954",
    nombre: NOMBRE_SISTEMA,
    id: ID_SISTEMA,
    version: VERSION_SISTEMA,
    numeroInstalacion: String(process.env.VERCEL_PROJECT_ID ?? "1"),
  };
}

const entornoQr = () => (process.env.VERIFACTU_ENTORNO === "pruebas" ? "pruebas" : "produccion") as "pruebas" | "produccion";
/** Envío de los registros a la AEAT activado (modo VERI*FACTU). Necesita el certificado: aún no está configurado. */
const verifactuActivo = () => process.env.VERIFACTU_ENVIO === "1";

const lugar = (...p: (string | null | undefined)[]) => p.filter(Boolean).join(", ");

const totalesDe = (lineas: { importe: unknown; ivaPct: unknown }[]): Totales =>
  calcularTotales(lineas.map((l) => ({ importe: centDe(l.importe as number), ivaPct: Number(l.ivaPct) })));

async function recalcular(facturaId: string) {
  const f = await db.factura.findUniqueOrThrow({ where: { id: facturaId }, include: { lineas: true } });
  if (f.estado !== "BORRADOR") return;
  const t = totalesDe(f.lineas);
  await db.factura.update({ where: { id: facturaId }, data: { base: t.base / 100, cuota: t.cuota / 100, total: t.total / 100 } });
}

/** Datos de facturación del cliente: los suyos o, si no tiene dirección, la de su primera piscina. */
function datosCliente(c: { nombre: string; nif: string | null; direccion: string | null; codigoPostal: string | null; municipio: string | null; provincia: string | null; piscinas?: { direccion: string; codigoPostal: string; municipio: string; provincia: string }[] }) {
  const p = c.piscinas?.[0];
  const direccion = c.direccion ? lugar(c.direccion, lugar(c.codigoPostal, c.municipio), c.provincia) : p ? lugar(p.direccion, lugar(p.codigoPostal, p.municipio), p.provincia) : null;
  return { nombre: c.nombre, nif: c.nif ? c.nif.toUpperCase().replace(/[\s-]/g, "") : null, direccion };
}

export type ResumenGeneracion = { creadas: number; clientes: string[]; sinPrecio: number };

/**
 * Borradores de la factura mensual: una por cliente, con la cuota de cada piscina (si no se ha cobrado ya ese mes)
 * y los productos facturables de las visitas del mes que aún no estén en ninguna factura.
 */
export async function generarFacturasMes(periodo: string, usuarioId: string): Promise<ResumenGeneracion> {
  const { desde, hasta } = limitesPeriodo(periodo, fechaMadrid);
  const mes = nombrePeriodo(periodo);
  const clientes = await db.cliente.findMany({
    where: { activo: true, facturas: { none: { periodo, estado: "BORRADOR" } } },
    include: { piscinas: { where: { activa: true }, orderBy: { nombre: "asc" } } },
    orderBy: { nombre: "asc" },
  });
  // cuotas ya cobradas este mes (en facturas no anuladas)
  const cobradas = new Set(
    (
      await db.lineaFactura.findMany({
        where: { tipo: "CUOTA", periodo, factura: { estado: { not: "ANULADA" }, tipo: { not: "R4" } } },
        select: { piscinaId: true },
      })
    ).map((l) => l.piscinaId),
  );
  const productos = await db.productoVisita.findMany({
    where: { facturable: true, lineaFacturaId: null, visita: { anuladaEn: null, fecha: { gte: desde, lt: hasta } } },
    include: { producto: { select: { nombre: true, unidad: true } }, visita: { select: { piscinaId: true } } },
  });
  let creadas = 0;
  let sinPrecio = 0;
  const nombres: string[] = [];
  for (const c of clientes) {
    const lineas: { tipo: "CUOTA" | "PRODUCTO"; piscinaId: string; periodo: string | null; concepto: string; cantidad: number; precio: number; ivaPct: number; importe: number; ids?: string[] }[] = [];
    const varias = c.piscinas.length > 1;
    for (const p of c.piscinas) {
      if (p.precioMensual != null && centDe(p.precioMensual) > 0 && !cobradas.has(p.id)) {
        const precio = centDe(p.precioMensual);
        lineas.push({ tipo: "CUOTA", piscinaId: p.id, periodo, concepto: `Mantenimiento de la piscina ${p.nombre}, ${mes}`, cantidad: 1, precio, ivaPct: 21, importe: precio });
      }
      // productos de esta piscina agrupados por producto, precio e IVA
      const grupos = new Map<string, typeof productos>();
      for (const u of productos.filter((x) => x.visita.piscinaId === p.id)) {
        if (u.precio == null) { sinPrecio++; continue; }
        const k = `${u.productoId}|${u.precio}|${u.ivaPct}`;
        grupos.set(k, [...(grupos.get(k) ?? []), u]);
      }
      for (const g of grupos.values()) {
        const cantidad = g.reduce((a, u) => a + Number(u.cantidad), 0);
        const precio = centDe(g[0].precio);
        lineas.push({
          tipo: "PRODUCTO",
          piscinaId: p.id,
          periodo: null,
          concepto: `${g[0].producto.nombre} (${g[0].producto.unidad})${varias ? `, piscina ${p.nombre}` : ""}, ${mes}`,
          cantidad,
          precio,
          ivaPct: Number(g[0].ivaPct),
          importe: importeLinea(cantidad, precio),
          ids: g.map((u) => u.id),
        });
      }
    }
    if (!lineas.length) continue;
    const f = await db.factura.create({
      data: {
        clienteId: c.id,
        periodo,
        descripcion: `Mantenimiento de piscina, ${mes}`,
        fechaOperacion: new Date(hasta.getTime() - 1000),
        formaPago: c.formaPago,
        creadoPorId: usuarioId,
        lineas: {
          create: lineas.map((l, i) => ({
            orden: i + 1,
            tipo: l.tipo,
            piscinaId: l.piscinaId,
            periodo: l.periodo,
            concepto: l.concepto,
            cantidad: l.cantidad,
            precio: l.precio / 100,
            ivaPct: l.ivaPct,
            importe: l.importe / 100,
            ...(l.ids ? { productos: { connect: l.ids.map((id) => ({ id })) } } : {}),
          })),
        },
      },
    });
    await recalcular(f.id);
    creadas++;
    nombres.push(c.nombre);
  }
  return { creadas, clientes: nombres, sinPrecio };
}

/** Borrador vacío para un cliente (factura suelta: una reparación, una puesta en marcha…). */
export async function crearBorrador(clienteId: string, usuarioId: string) {
  const c = await db.cliente.findUniqueOrThrow({ where: { id: clienteId } });
  return db.factura.create({ data: { clienteId: c.id, formaPago: c.formaPago, descripcion: "Servicios de mantenimiento de piscina", creadoPorId: usuarioId } });
}

export async function anadirLinea(facturaId: string, concepto: string, cantidad: number, precioCent: number, ivaPct: number) {
  const f = await db.factura.findUniqueOrThrow({ where: { id: facturaId }, include: { lineas: { select: { orden: true } } } });
  if (f.estado !== "BORRADOR") throw new ErrorFactura("La factura ya está emitida");
  if (!concepto.trim()) throw new ErrorFactura("Escribe el concepto");
  const orden = Math.max(0, ...f.lineas.map((l) => l.orden)) + 1;
  await db.lineaFactura.create({
    data: { facturaId, orden, concepto: concepto.trim().slice(0, 500), cantidad, precio: precioCent / 100, ivaPct, importe: importeLinea(cantidad, precioCent) / 100 },
  });
  await recalcular(facturaId);
}

export async function quitarLinea(facturaId: string, lineaId: string) {
  await db.lineaFactura.deleteMany({ where: { id: lineaId, facturaId, factura: { estado: "BORRADOR" } } });
  await recalcular(facturaId);
}

/** Borra un borrador: sus productos vuelven a quedar pendientes de facturar. */
export async function borrarBorrador(facturaId: string) {
  const n = await db.factura.deleteMany({ where: { id: facturaId, estado: "BORRADOR" } });
  if (!n.count) throw new ErrorFactura("Solo se pueden borrar borradores");
}

/** Crea un borrador de rectificativa por diferencias con las líneas de la original en negativo. */
export async function crearRectificativa(facturaId: string, motivo: string, usuarioId: string) {
  const o = await db.factura.findUniqueOrThrow({ where: { id: facturaId }, include: { lineas: { orderBy: { orden: "asc" } } } });
  if (o.estado !== "EMITIDA" || o.tipo !== "F1") throw new ErrorFactura("Solo se puede rectificar una factura completa emitida");
  if (!motivo.trim()) throw new ErrorFactura("Indica el motivo de la rectificación");
  const f = await db.factura.create({
    data: {
      tipo: "R4",
      clienteId: o.clienteId,
      fechaOperacion: o.fechaOperacion,
      descripcion: `Rectificación de la factura ${o.numSerie}`,
      rectificadaId: o.id,
      motivoRectificacion: motivo.trim().slice(0, 500),
      formaPago: o.formaPago,
      creadoPorId: usuarioId,
      lineas: {
        create: o.lineas.map((l, i) => ({
          orden: i + 1,
          tipo: "OTRO" as const,
          piscinaId: l.piscinaId,
          concepto: `Anula: ${l.concepto}`,
          cantidad: -Number(l.cantidad),
          precio: l.precio,
          ivaPct: l.ivaPct,
          importe: -Number(l.importe),
        })),
      },
    },
  });
  await recalcular(f.id);
  return f;
}

type EmpresaFactura = { razonSocial: string; nif: string; direccion: string; codigoPostal: string; municipio: string; provincia: string; telefono: string | null; email: string | null };

/** Tipo de factura que corresponde y lo que impide emitirla. */
export function problemasParaEmitir(
  f: { tipo: "F1" | "F2" | "R4"; lineas: unknown[]; total: number },
  cliente: { nif: string | null; direccion: string | null },
  empresa: EmpresaFactura | null,
): { tipo: "F1" | "F2" | "R4"; problemas: string[] } {
  const p: string[] = [];
  if (!empresa || !empresa.razonSocial || !empresa.direccion) p.push("Rellena los datos de tu empresa (razón social y dirección)");
  else if (!nifValido(empresa.nif)) p.push("El NIF de tu empresa no es válido");
  if (!f.lineas.length) p.push("La factura no tiene líneas");
  let tipo = f.tipo;
  if (tipo !== "R4") {
    if (f.total <= 0) p.push("El total debe ser mayor que cero (para restar, haz una rectificativa)");
    const nifOk = !!cliente.nif && nifValido(cliente.nif);
    if (cliente.nif && !nifOk) p.push("El NIF del cliente no es válido");
    if (nifOk) {
      tipo = "F1";
      if (!cliente.direccion) p.push("Falta la dirección del cliente");
    } else if (!cliente.nif) {
      if (f.total <= LIMITE_SIMPLIFICADA_CENT) tipo = "F2";
      else p.push("Pasa de 400 €: pon el NIF del cliente para hacer una factura completa");
    }
  } else {
    if (f.total === 0) p.push("La rectificativa no cambia ningún importe");
    if (!cliente.nif || !nifValido(cliente.nif)) p.push("La rectificativa necesita el NIF del cliente");
  }
  return { tipo, problemas: p };
}

/**
 * Emite la factura: número correlativo de su serie y año, fecha de hoy, copia de los datos del cliente,
 * registro de alta Verifactu encadenado al anterior y PDF con QR. Todo o nada.
 */
export async function emitirFactura(facturaId: string) {
  const ahora = new Date();
  const emitida = await db.$transaction(
    async (tx) => {
      await bloquear(tx);
      const f = await tx.factura.findUniqueOrThrow({
        where: { id: facturaId },
        include: { lineas: true, cliente: { include: { piscinas: { take: 1, orderBy: { createdAt: "asc" } } } }, rectificada: true },
      });
      if (f.estado !== "BORRADOR") throw new ErrorFactura("La factura ya está emitida");
      const empresa = await tx.empresa.findFirst();
      if (empresa?.demo) throw new ErrorFactura("En la demo no se emiten facturas: son datos de ejemplo. Puedes ver el borrador en PDF.");
      const c = datosCliente(f.cliente);
      const t = totalesDe(f.lineas);
      const { tipo, problemas } = problemasParaEmitir({ tipo: f.tipo, lineas: f.lineas, total: t.total }, c, empresa);
      if (problemas.length || !empresa) throw new ErrorFactura(problemas.join(". "));

      const anio = fechaAeat(ahora).slice(6);
      const serie = `${tipo === "F1" ? "F" : tipo === "F2" ? "S" : "R"}${anio}`;
      const contador = await tx.serieFactura.upsert({
        where: { empresaId_codigo: { empresaId: await empresaActual(), codigo: serie } },
        create: { codigo: serie, ultimoNumero: 1 },
        update: { ultimoNumero: { increment: 1 } },
      });
      const numero = contador.ultimoNumero;
      const numSerie = `${serie}-${String(numero).padStart(5, "0")}`;
      const fechaExp = fechaAeat(ahora);
      const huso = fechaHoraHuso(ahora);
      const { secuencia, anterior } = await registroAnterior(tx);
      const cuota = decimalAeat(t.cuota);
      const total = decimalAeat(t.total);
      const huella = huellaAlta({
        idEmisor: empresa.nif,
        numSerie,
        fechaExpedicion: fechaExp,
        tipoFactura: tipo,
        cuotaTotal: cuota,
        importeTotal: total,
        huellaAnterior: anterior?.huella ?? "",
        fechaHoraHuso: huso,
      });
      const xml = xmlAlta({
        emisor: { nombre: empresa.razonSocial, nif: empresa.nif },
        numSerie,
        fechaExpedicion: fechaExp,
        fechaOperacion: f.fechaOperacion && f.fechaOperacion < ahora ? fechaAeat(f.fechaOperacion) : null,
        tipoFactura: tipo,
        rectificada: f.rectificada?.numSerie && f.rectificada.fechaExpedicion ? { numSerie: f.rectificada.numSerie, fechaExpedicion: fechaAeat(f.rectificada.fechaExpedicion) } : null,
        descripcion: f.descripcion,
        destinatario: tipo === "F2" || !c.nif ? null : { nombre: c.nombre, nif: c.nif },
        tramos: t.tramos.map((x) => ({ tipo: decimalAeat(x.tipo * 100), base: decimalAeat(x.base), cuota: decimalAeat(x.cuota) })),
        cuota,
        total,
        anterior,
        fechaHoraHuso: huso,
        huella,
        sistema: sistemaInformatico(),
      });
      await tx.registroVerifactu.create({
        data: {
          secuencia, tipo: "ALTA", facturaId: f.id, idEmisor: empresa.nif, numSerie, fechaExpedicion: fechaExp, tipoFactura: tipo,
          cuotaTotal: cuota, importeTotal: total, huellaAnterior: anterior?.huella ?? null, fechaHoraHuso: huso, huella, xml, createdAt: ahora,
        },
      });
      return tx.factura.update({
        where: { id: f.id },
        data: {
          estado: "EMITIDA",
          tipo,
          serie,
          numero,
          numSerie,
          fechaExpedicion: ahora,
          fechaOperacion: f.fechaOperacion && f.fechaOperacion < ahora ? f.fechaOperacion : null,
          clienteNombre: c.nombre,
          clienteNif: c.nif,
          clienteDireccion: c.direccion,
          base: t.base / 100,
          cuota: t.cuota / 100,
          total: t.total / 100,
        },
      });
    },
    { timeout: 20000 },
  );
  await guardarPdf(emitida.id).catch((e) => console.error("No se pudo guardar el PDF de la factura", e));
  return emitida;
}

/** Anula una factura emitida por error: registro de anulación encadenado. El número no se reutiliza. */
export async function anularFactura(facturaId: string, motivo: string) {
  if (!motivo.trim()) throw new ErrorFactura("Indica el motivo de la anulación");
  const ahora = new Date();
  await db.$transaction(
    async (tx) => {
      await bloquear(tx);
      const f = await tx.factura.findUniqueOrThrow({ where: { id: facturaId }, include: { rectificativas: { where: { estado: "EMITIDA" } } } });
      if (f.estado !== "EMITIDA") throw new ErrorFactura("Solo se puede anular una factura emitida");
      if (f.rectificativas.length) throw new ErrorFactura("Tiene rectificativas emitidas: rectifícala en lugar de anularla");
      const alta = await tx.registroVerifactu.findFirstOrThrow({ where: { facturaId, tipo: "ALTA" } });
      const { secuencia, anterior } = await registroAnterior(tx);
      const huso = fechaHoraHuso(ahora);
      const huella = huellaAnulacion({ idEmisor: alta.idEmisor, numSerie: alta.numSerie, fechaExpedicion: alta.fechaExpedicion, huellaAnterior: anterior?.huella ?? "", fechaHoraHuso: huso });
      const xml = xmlAnulacion({ emisorNif: alta.idEmisor, numSerie: alta.numSerie, fechaExpedicion: alta.fechaExpedicion, anterior, fechaHoraHuso: huso, huella, sistema: sistemaInformatico() });
      await tx.registroVerifactu.create({
        data: {
          secuencia, tipo: "ANULACION", facturaId, idEmisor: alta.idEmisor, numSerie: alta.numSerie, fechaExpedicion: alta.fechaExpedicion,
          huellaAnterior: anterior?.huella ?? null, fechaHoraHuso: huso, huella, xml, createdAt: ahora,
        },
      });
      await tx.factura.update({ where: { id: facturaId }, data: { estado: "ANULADA", motivoAnulacion: motivo.trim().slice(0, 500) } });
      // los productos de la factura anulada vuelven a estar pendientes de facturar
      await tx.productoVisita.updateMany({ where: { lineaFactura: { facturaId } }, data: { lineaFacturaId: null } });
    },
    { timeout: 20000 },
  );
}

async function datosPdf(facturaId: string): Promise<{ f: { id: string; numSerie: string | null; serie: string | null; rutaPdf: string | null; estado: string }; datos: DatosPdfFactura }> {
  const f = await db.factura.findUniqueOrThrow({
    where: { id: facturaId },
    include: { lineas: { orderBy: { orden: "asc" } }, rectificada: true, registros: { where: { tipo: "ALTA" } } },
  });
  if (f.estado === "BORRADOR" || !f.numSerie || !f.fechaExpedicion) throw new ErrorFactura("La factura no está emitida");
  const empresa = await db.empresa.findFirst();
  if (!empresa) throw new ErrorFactura("Faltan los datos de la empresa");
  const alta = f.registros[0];
  const t = totalesDe(f.lineas);
  return {
    f,
    datos: {
      numSerie: f.numSerie,
      tipo: f.tipo,
      fechaExpedicion: f.fechaExpedicion,
      fechaOperacion: f.fechaOperacion,
      emisor: {
        nombre: empresa.razonSocial,
        nif: alta?.idEmisor ?? empresa.nif,
        direccion: lugar(empresa.direccion, lugar(empresa.codigoPostal, empresa.municipio), empresa.provincia),
        telefono: empresa.telefono,
        email: empresa.email,
      },
      cliente: { nombre: f.clienteNombre ?? "", nif: f.clienteNif, direccion: f.clienteDireccion },
      lineas: f.lineas.map((l) => ({ concepto: l.concepto, cantidad: Number(l.cantidad), precio: centDe(l.precio), ivaPct: Number(l.ivaPct), importe: centDe(l.importe) })),
      tramos: t.tramos,
      base: centDe(f.base),
      cuota: centDe(f.cuota),
      total: centDe(f.total),
      rectificada: f.rectificada?.numSerie && f.rectificada.fechaExpedicion ? { numSerie: f.rectificada.numSerie, fechaExpedicion: f.rectificada.fechaExpedicion, motivo: f.motivoRectificacion } : null,
      observaciones: f.observaciones,
      formaPago: f.formaPago,
      vencimiento: f.vencimiento,
      urlQr: urlQr({
        nif: alta?.idEmisor ?? empresa.nif,
        numSerie: f.numSerie,
        fecha: alta?.fechaExpedicion ?? fechaAeat(f.fechaExpedicion),
        importe: alta?.importeTotal ?? decimalAeat(centDe(f.total)),
        entorno: entornoQr(),
      }),
      verifactu: verifactuActivo(),
      anulada: f.estado === "ANULADA",
    },
  };
}

export async function guardarPdf(facturaId: string) {
  const { f, datos } = await datosPdf(facturaId);
  if (f.rutaPdf) return f.rutaPdf;
  const pdf = await generarPdfFactura(datos);
  const ruta = `facturas/e${await empresaActual()}/${f.serie}/${f.numSerie}.pdf`;
  await guardar(ruta, pdf);
  await db.factura.update({ where: { id: f.id }, data: { rutaPdf: ruta } });
  return ruta;
}

/** PDF de la factura: la copia guardada al emitir; si es anulada, se genera con la marca de anulación. */
export async function pdfFactura(facturaId: string): Promise<{ nombre: string; pdf: Uint8Array }> {
  const { f, datos } = await datosPdf(facturaId);
  const nombre = `${f.numSerie}.pdf`;
  if (f.estado === "ANULADA") return { nombre, pdf: await generarPdfFactura(datos) };
  if (f.rutaPdf) return { nombre, pdf: await leer(f.rutaPdf) };
  await guardarPdf(f.id);
  return pdfFactura(f.id);
}

/** Vista previa de un borrador: mismo diseño, sin número ni QR y con marca de agua. */
export async function pdfBorrador(facturaId: string): Promise<{ nombre: string; pdf: Uint8Array }> {
  const f = await db.factura.findUniqueOrThrow({
    where: { id: facturaId },
    include: { lineas: { orderBy: { orden: "asc" } }, cliente: { include: { piscinas: { take: 1, orderBy: { createdAt: "asc" } } } }, rectificada: true },
  });
  if (f.estado !== "BORRADOR") throw new ErrorFactura("La factura ya está emitida");
  const empresa = await db.empresa.findFirst();
  const c = datosCliente(f.cliente);
  const t = totalesDe(f.lineas);
  const { tipo } = problemasParaEmitir({ tipo: f.tipo, lineas: f.lineas, total: t.total }, c, empresa);
  const pdf = await generarPdfFactura({
    numSerie: `${tipo === "F1" ? "F" : tipo === "F2" ? "S" : "R"}${new Date().getFullYear()}-?????`,
    tipo,
    fechaExpedicion: new Date(),
    fechaOperacion: f.fechaOperacion,
    emisor: empresa?.razonSocial
      ? { nombre: empresa.razonSocial, nif: empresa.nif, direccion: lugar(empresa.direccion, lugar(empresa.codigoPostal, empresa.municipio), empresa.provincia), telefono: empresa.telefono, email: empresa.email }
      : { nombre: "(Datos de tu empresa)", nif: "-", direccion: "Rellénalos en Empresa" },
    cliente: c,
    lineas: f.lineas.map((l) => ({ concepto: l.concepto, cantidad: Number(l.cantidad), precio: centDe(l.precio), ivaPct: Number(l.ivaPct), importe: centDe(l.importe) })),
    tramos: t.tramos,
    base: t.base,
    cuota: t.cuota,
    total: t.total,
    rectificada: f.rectificada?.numSerie && f.rectificada.fechaExpedicion ? { numSerie: f.rectificada.numSerie, fechaExpedicion: f.rectificada.fechaExpedicion, motivo: f.motivoRectificacion } : null,
    observaciones: f.observaciones,
    formaPago: f.formaPago,
    vencimiento: f.vencimiento,
    urlQr: "",
    verifactu: false,
    borrador: true,
  });
  return { nombre: "borrador-factura.pdf", pdf };
}

/** Recalcula todas las huellas y comprueba que cada registro enlaza con el anterior. */
export async function comprobarCadena() {
  const regs = await db.registroVerifactu.findMany({ orderBy: { secuencia: "asc" } });
  const errores: string[] = [];
  let previa = "";
  regs.forEach((r, i) => {
    if (r.secuencia !== i + 1) errores.push(`Falta el registro ${i + 1}`);
    if ((r.huellaAnterior ?? "") !== previa) errores.push(`El registro ${r.secuencia} (${r.numSerie}) no enlaza con el anterior`);
    const h =
      r.tipo === "ALTA"
        ? huellaAlta({ idEmisor: r.idEmisor, numSerie: r.numSerie, fechaExpedicion: r.fechaExpedicion, tipoFactura: r.tipoFactura ?? "", cuotaTotal: r.cuotaTotal ?? "", importeTotal: r.importeTotal ?? "", huellaAnterior: r.huellaAnterior ?? "", fechaHoraHuso: r.fechaHoraHuso })
        : huellaAnulacion({ idEmisor: r.idEmisor, numSerie: r.numSerie, fechaExpedicion: r.fechaExpedicion, huellaAnterior: r.huellaAnterior ?? "", fechaHoraHuso: r.fechaHoraHuso });
    if (h !== r.huella) errores.push(`La huella del registro ${r.secuencia} (${r.numSerie}) no cuadra`);
    previa = r.huella;
  });
  return { registros: regs.length, errores };
}

"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requerir } from "@/lib/auth";
import { txt, opc } from "@/lib/formularios";
import { evaluar, medidasPara, type Medida, type Valores } from "@/lib/visitas/calidad-agua";
import { leerMedida, medidaFueraDeLimites, nombreMedida } from "@/lib/visitas/parte";
import { esTarea } from "@/lib/visitas/tareas";
import { archivos, ErrorFoto, guardarFirma, guardarFotoVisita, MAX_FOTOS, tokenPublico } from "@/lib/visitas/fotos";

export type Resultado = { error?: string };

/**
 * Guarda el parte de visita. Una vez guardado no se puede modificar ni borrar (lo impide la base de datos):
 * es el registro de autocontrol del art. 4.3 del RD 742/2013. Si hay un error, se anula con motivo y se hace otro.
 */
export async function guardarVisita(fd: FormData): Promise<Resultado> {
  const s = await requerir();
  const piscinaId = txt(fd, "piscinaId");
  const piscina = await db.piscina.findUnique({ where: { id: piscinaId }, select: { id: true, activa: true, tratamiento: true, ubicacion: true, climatizada: true } });
  if (!piscina || !piscina.activa) return { error: "La piscina no existe o está de baja" };

  const interior = piscina.ubicacion === "INTERIOR";
  const pedidas = medidasPara(piscina.tratamiento, interior);
  const valores: Valores = { interior, climatizada: piscina.climatizada };
  const datos: Partial<Record<Medida, number | null>> = {};
  for (const clave of pedidas) {
    const v = leerMedida(fd.get(clave));
    if (v !== null && (Number.isNaN(v) || medidaFueraDeLimites(clave, v))) return { error: `Revisa el valor de «${nombreMedida(clave)}»` };
    datos[clave] = v;
    valores[clave] = v;
  }
  const t = txt(fd, "transparente");
  const transparente = t === "si" ? true : t === "no" ? false : null;
  valores.transparente = transparente;

  if (!pedidas.some((c) => datos[c] != null)) return { error: "Anota al menos una medida del agua" };

  const avisos = evaluar(valores);
  const medidasCorrectoras = opc(fd, "medidasCorrectoras");
  if (avisos.length && !medidasCorrectoras) return { error: "Hay valores fuera de rango: escribe las medidas correctoras que has tomado" };

  const tareas = [...new Set(fd.getAll("tareas").map(String).filter(esTarea))];

  // productos: filas producto/cantidad
  const ids = fd.getAll("productoId").map(String);
  const cantidades = fd.getAll("cantidad").map((c) => leerMedida(c));
  const usados = new Map<string, number>();
  ids.forEach((id, i) => {
    const c = cantidades[i];
    if (!id || c == null) return;
    usados.set(id, (usados.get(id) ?? 0) + (Number.isNaN(c) ? 0 : c));
  });
  for (const c of cantidades) if (c != null && (Number.isNaN(c) || c <= 0 || c > 10000)) return { error: "Revisa las cantidades de producto" };
  const catalogo = usados.size
    ? await db.producto.findMany({ where: { id: { in: [...usados.keys()] }, activo: true } })
    : [];
  if (catalogo.length !== usados.size) return { error: "Algún producto ya no está en el catálogo" };

  const antes = archivos(fd, "fotosAntes");
  const despues = archivos(fd, "fotosDespues");
  if (antes.length + despues.length > MAX_FOTOS) return { error: `Como máximo ${MAX_FOTOS} fotos por visita` };

  const firmaNombre = opc(fd, "firmaNombre");
  const firmaDatos = txt(fd, "firma");

  let fotos: { momento: "ANTES" | "DESPUES"; ruta: string; tipo: string }[] = [];
  let firmaRuta: string | null = null;
  try {
    fotos = [
      ...(await Promise.all(antes.map(async (f) => ({ momento: "ANTES" as const, ...(await guardarFotoVisita(s.empresaId, f)) })))),
      ...(await Promise.all(despues.map(async (f) => ({ momento: "DESPUES" as const, ...(await guardarFotoVisita(s.empresaId, f)) })))),
    ];
    if (firmaDatos) firmaRuta = await guardarFirma(s.empresaId, firmaDatos);
  } catch (e) {
    if (e instanceof ErrorFoto) return { error: e.message };
    console.error(e);
    return { error: "No se han podido guardar las fotos. Prueba otra vez." };
  }

  const visita = await db.visita.create({
    data: {
      piscinaId: piscina.id,
      tecnicoId: s.tecnicoId,
      creadoPorId: s.id,
      ...datos,
      transparente,
      tareas,
      observaciones: opc(fd, "observaciones"),
      medidasCorrectoras,
      fueraDeRango: avisos.length > 0,
      cierre: avisos.some((a) => a.estado === "cierre"),
      firmaNombre: firmaRuta ? firmaNombre : null,
      firmaRuta,
      token: tokenPublico(),
      fotos: { create: fotos },
      productos: {
        create: catalogo.map((p) => ({ productoId: p.id, cantidad: usados.get(p.id)!, precio: p.precio, ivaPct: p.ivaPct, facturable: p.facturable })),
      },
    },
    select: { id: true },
  });
  revalidatePath("/tecnico");
  redirect(`/tecnico/parte/${visita.id}?ok=1`);
}

/** Anota que se ha avisado al propietario (el envío lo hace el móvil con WhatsApp o el correo). */
export async function marcarAviso(id: string, canal: "WHATSAPP" | "EMAIL") {
  await requerir();
  await db.visita.updateMany({ where: { id, anuladaEn: null }, data: { avisoEnviadoEn: new Date(), avisoCanal: canal } });
  revalidatePath(`/visitas/${id}`);
}

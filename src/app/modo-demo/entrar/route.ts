import { NextResponse, type NextRequest } from "next/server";
import { abrirSesion, inicioDe } from "@/lib/auth";
import { crearDemo, ErrorDemo } from "@/lib/empresa/demo";
import { verificarEnlacePanel } from "@/lib/empresa/enlace-panel";

export const dynamic = "force-dynamic";

function texto(t: string, status: number) {
  return new NextResponse(t, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

/**
 * «Ver demo» desde el panel de apps: crea una empresa de ejemplo nueva (como el botón «Ver demo» de la web)
 * y entra como administrador con el nombre de la persona del panel, p. ej. «Enric (demo)».
 */
export async function GET(req: NextRequest) {
  let quien;
  try {
    quien = await verificarEnlacePanel(req.nextUrl.searchParams.get("t") ?? "");
  } catch (err) {
    return texto(`Demo: ${err instanceof ErrorDemo ? err.message : "enlace no válido"}`, 401);
  }
  let u;
  try {
    u = await crearDemo(new Date(), `${quien.nombre} (demo)`);
  } catch (err) {
    if (err instanceof ErrorDemo) return texto(`Demo: ${err.message}`, 429);
    throw err;
  }
  await abrirSesion(u);
  const r = NextResponse.redirect(new URL(inicioDe(u), req.url));
  r.headers.set("Cache-Control", "no-store");
  r.headers.set("Referrer-Policy", "no-referrer");
  return r;
}

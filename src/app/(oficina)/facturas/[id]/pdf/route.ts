import { db } from "@/lib/db";
import { sesionActual } from "@/lib/auth";
import { pdfBorrador, pdfFactura } from "@/lib/facturacion/facturas";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await sesionActual();
  if (!s || s.rol === "TECNICO") return new Response("No autorizado", { status: 401 });
  const { id } = await params;
  const f = await db.factura.findUnique({ where: { id }, select: { estado: true } });
  if (!f) return new Response("No encontrada", { status: 404 });
  const { nombre, pdf } = f.estado === "BORRADOR" ? await pdfBorrador(id) : await pdfFactura(id);
  return new Response(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nombre}"`, "Cache-Control": "private, no-store" } });
}

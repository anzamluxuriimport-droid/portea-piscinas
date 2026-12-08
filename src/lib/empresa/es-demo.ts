import "server-only";
import { dbGlobal } from "@/lib/db";

/** La empresa es una demo (datos de ejemplo que caducan). */
export async function esDemo(empresaId: number) {
  const e = await dbGlobal.empresa.findUnique({ where: { id: empresaId }, select: { demo: true } });
  return Boolean(e?.demo);
}

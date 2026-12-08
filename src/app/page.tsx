import { redirect } from "next/navigation";
import { inicioDe, sesionActual } from "@/lib/auth";

/** La portada lleva a la app (la web comercial llega en la semana 5). */
export default async function Inicio() {
  const s = await sesionActual();
  redirect(s ? inicioDe(s) : "/login");
}

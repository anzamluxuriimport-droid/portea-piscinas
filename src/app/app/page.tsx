import { redirect } from "next/navigation";
import { inicioDe, requerir } from "@/lib/auth";

/** Puerta de entrada de la app instalada en el móvil (start_url del manifest). */
export default async function EntrarApp() {
  const s = await requerir();
  redirect(inicioDe(s));
}

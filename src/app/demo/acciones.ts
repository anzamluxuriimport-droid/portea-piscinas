"use server";
import { redirect } from "next/navigation";
import { abrirSesion } from "@/lib/auth";
import { crearDemo, ErrorDemo } from "@/lib/empresa/demo";

/** «Ver demo»: crea una empresa de ejemplo solo para este visitante y entra en ella. */
export async function verDemo() {
  let usuario;
  try {
    usuario = await crearDemo();
  } catch (e) {
    if (e instanceof ErrorDemo) redirect(`/login?demo=${encodeURIComponent(e.message)}`);
    throw e;
  }
  await abrirSesion(usuario);
  redirect("/panel");
}

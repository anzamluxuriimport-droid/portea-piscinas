"use server";
import { redirect } from "next/navigation";
import { cerrarSesion } from "./auth";

export async function salir() {
  await cerrarSesion();
  redirect("/login");
}

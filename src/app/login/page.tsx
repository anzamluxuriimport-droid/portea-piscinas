import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { iniciarSesion, inicioDe } from "@/lib/auth";
import { txt } from "@/lib/formularios";
import { dbGlobal } from "@/lib/db";
import { altasAbiertas } from "@/lib/config";
import { Marca } from "@/components/Marca";
import { InstalarApp } from "@/components/InstalarApp";
import { BotonDemo } from "@/components/BotonDemo";
import { PieLegal } from "@/components/PieLegal";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

async function entrar(fd: FormData) {
  "use server";
  const s = await iniciarSesion(txt(fd, "email"), String(fd.get("password") ?? ""));
  if (!s) redirect("/login?error=1");
  redirect(inicioDe(s));
}

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; demo?: string }> }) {
  const { error, demo } = await searchParams;
  if ((await dbGlobal.usuario.count()) === 0) redirect("/configuracion-inicial");
  return (
    <main className="acceso">
      <div className="tarjeta">
        <Marca />
        <h1>Entrar</h1>
        <p className="suave">Rutas, visitas y libro de registro de tus piscinas, en el móvil y en el ordenador.</p>
        {error && <p className="mensaje error" role="alert">Email o contraseña incorrectos.</p>}
        {demo && <p className="mensaje aviso" role="alert">{demo.slice(0, 160)}</p>}
        <form action={entrar} className="rejilla" style={{ gridTemplateColumns: "1fr", marginTop: 20 }}>
          <label>Email<input name="email" type="email" autoComplete="username" required autoFocus /></label>
          <label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
          <button type="submit">Entrar</button>
        </form>
        <div className="acciones" style={{ marginTop: 16 }}>
          <BotonDemo texto="Ver demo sin registrarte" />
          <InstalarApp className="secundario" texto="Descargar la app en el móvil" />
        </div>
        {altasAbiertas() && (
          <p className="suave" style={{ marginTop: 20, marginBottom: 0 }}>
            ¿Aún no tienes cuenta? <a href="/alta">Prueba gratis 30 días</a>
          </p>
        )}
      </div>
      <PieLegal />
    </main>
  );
}

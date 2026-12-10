import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { altasAbiertas } from "@/lib/config";
import { iniciarSesion } from "@/lib/auth";
import { altaEmpresa, ErrorAlta } from "@/lib/empresa/alta";
import { DIAS_PRUEBA, euros, PLANES, type Plan } from "@/lib/empresa/suscripcion";
import { opc, txt } from "@/lib/formularios";
import { Direccion } from "@/components/Direccion";
import { Marca } from "@/components/Marca";
import { BotonDemo } from "@/components/BotonDemo";
import { PieLegal } from "@/components/PieLegal";

export const metadata: Metadata = { title: "Prueba gratis" };
export const dynamic = "force-dynamic";

async function darDeAlta(fd: FormData) {
  "use server";
  if (!altasAbiertas()) redirect("/alta");
  // campo trampa: invisible para personas, los robots lo rellenan
  if (txt(fd, "web")) redirect("/login");
  const email = txt(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const plan: Plan = txt(fd, "plan") === "EQUIPO" ? "EQUIPO" : "AUTONOMO";
  try {
    await altaEmpresa({
      razonSocial: txt(fd, "razonSocial"),
      nif: txt(fd, "nif"),
      direccion: txt(fd, "direccion"),
      codigoPostal: txt(fd, "codigoPostal"),
      municipio: txt(fd, "municipio"),
      provincia: txt(fd, "provincia"),
      telefono: opc(fd, "telefono"),
      plan,
      nombre: txt(fd, "nombre"),
      email,
      password,
      tambienTecnico: fd.get("tecnico") === "on",
      aceptaCondiciones: fd.get("acepto") === "on",
    });
  } catch (e) {
    const msg = e instanceof ErrorAlta ? e.message : "No se ha podido dar el alta. Revisa los datos o escríbenos.";
    if (!(e instanceof ErrorAlta)) console.error("Alta de empresa", e);
    redirect("/alta?error=" + encodeURIComponent(msg));
  }
  await iniciarSesion(email, password);
  redirect("/panel?ok=" + encodeURIComponent("¡Bienvenido! Empieza por dar de alta tus clientes y sus piscinas."));
}

export default async function Alta({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (!altasAbiertas()) {
    return (
      <main className="acceso">
        <div className="tarjeta">
          <Marca />
          <h1>Muy pronto</h1>
          <p className="suave">Todavía no se pueden dar de alta empresas nuevas. Si quieres probar la app, escríbenos a hola@portealabs.com.</p>
          <div className="acciones"><BotonDemo texto="Ver la demo" className="" /><a className="boton secundario" href="/login">Entrar</a></div>
        </div>
        <PieLegal />
      </main>
    );
  }
  return (
    <main className="acceso">
      <div className="tarjeta ancha">
        <Marca />
        <h1>Prueba gratis {DIAS_PRUEBA} días</h1>
        <p className="suave">Todo incluido, sin tarjeta y sin compromiso. Tus datos son solo tuyos: ninguna otra empresa los ve.</p>
        {error && <p className="mensaje error" role="alert">{error}</p>}
        <form action={darDeAlta}>
          <fieldset>
            <legend>¿Qué plan te encaja?</legend>
            <div className="precios">
              {(Object.keys(PLANES) as Plan[]).map((k, i) => (
                <label key={k} className="precio">
                  <input type="radio" name="plan" value={k} defaultChecked={i === 0} />
                  <strong>{PLANES[k].nombre}</strong>
                  <span className="importe">{euros(PLANES[k].precio)}</span> <span className="suave">/mes + IVA</span>
                  <span className="suave" style={{ display: "block" }}>{PLANES[k].resumen}</span>
                </label>
              ))}
            </div>
            <p className="suave pequeno">No se cobra nada durante la prueba. Puedes cambiar de plan cuando quieras.</p>
          </fieldset>
          <fieldset>
            <legend>Tu empresa</legend>
            <div className="rejilla">
              <label>Nombre o razón social<input name="razonSocial" required /></label>
              <label>NIF<input name="nif" required /></label>
              <label className="ancho">Dirección<input name="direccion" required /></label>
              <Direccion nombres={{ cp: "codigoPostal", municipio: "municipio", provincia: "provincia" }} provinciaObligatoria />
              <label>Teléfono<input name="telefono" type="tel" /></label>
            </div>
          </fieldset>
          <fieldset>
            <legend>Tu usuario</legend>
            <div className="rejilla">
              <label>Nombre<input name="nombre" autoComplete="name" required /></label>
              <label>Email<input name="email" type="email" autoComplete="username" required /></label>
              <label>Contraseña (mín. 10)<input name="password" type="password" minLength={10} autoComplete="new-password" required /></label>
              <label className="check ancho"><input type="checkbox" name="tecnico" defaultChecked /> Yo también hago visitas (me apunto como técnico)</label>
            </div>
          </fieldset>
          <label className="check">
            <input type="checkbox" name="acepto" required /> He leído y acepto las <a href="/legal/condiciones" target="_blank">condiciones generales</a> y el <a href="/legal/encargo-tratamiento" target="_blank">contrato de encargo del tratamiento</a>.
          </label>
          <p className="suave pequeno">
            Responsable: PORTEA LABS SL. Finalidad: darte de alta y prestarte el servicio. Base legal: el contrato. No cedemos tus datos salvo a los proveedores que alojan el servicio y cuando lo exige la ley. Puedes ejercer tus derechos en hola@portealabs.com. Más información en la <a href="/legal/privacidad" target="_blank">política de privacidad</a>.
          </p>
          <input name="web" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1 }} />
          <div className="acciones">
            <button type="submit">Empezar la prueba gratis</button>
            <span className="suave pequeno">¿Ya tienes cuenta? <a href="/login">Entrar</a></span>
          </div>
        </form>
      </div>
      <PieLegal />
    </main>
  );
}

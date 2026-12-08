import type { Metadata } from "next";
import { requerirSesion } from "@/lib/auth";
import { accesoEmpresa } from "@/lib/empresa/acceso";
import { euros, PLANES, type Plan } from "@/lib/empresa/suscripcion";
import { verFecha } from "@/lib/formularios";
import { salir } from "@/lib/acciones-comunes";
import { Marca } from "@/components/Marca";

export const metadata: Metadata = { title: "Suscripción" };

/**
 * Estado de la suscripción. El cobro con Stripe (como en Portea) se conecta en la semana 5;
 * hasta entonces, al acabar la prueba se avisa de que hay que escribirnos para seguir.
 */
export default async function Suscripcion() {
  const s = await requerirSesion();
  const a = await accesoEmpresa(s.empresaId);
  return (
    <main className="acceso">
      <div className="tarjeta ancha">
        <Marca href="/app" />
        <h1>Suscripción</h1>
        {a.tipo === "prueba" && <p>Estás en la prueba gratis hasta el {verFecha(a.hasta, false)}.</p>}
        {(a.tipo === "activa" || a.tipo === "libre") && <p>Tu suscripción está activa.</p>}
        {a.tipo === "caducada" && (
          <p className="mensaje aviso">
            {a.motivo === "prueba-terminada" ? "Se ha terminado la prueba gratis." : "La suscripción no está activa."} Tus datos siguen guardados:
            elige un plan para seguir usando la app.
          </p>
        )}
        <div className="precios">
          {(Object.keys(PLANES) as Plan[]).map((k) => (
            <div key={k} className="precio">
              <strong>{PLANES[k].nombre}</strong>
              <span className="importe">{euros(PLANES[k].precio)}</span> <span className="suave">/mes + IVA</span>
              <span className="suave" style={{ display: "block" }}>{PLANES[k].resumen}</span>
            </div>
          ))}
        </div>
        <p className="suave" style={{ marginTop: 16 }}>
          {s.rol === "ADMIN" ? "Para contratar, escríbenos a hola@portealabs.com y te lo activamos hoy mismo." : "Avisa al administrador de tu empresa."}
        </p>
        <div className="acciones">
          <a className="boton secundario" href="/app">Volver a la app</a>
          <form action={salir} className="en-linea"><button className="secundario" type="submit">Salir</button></form>
        </div>
      </div>
    </main>
  );
}

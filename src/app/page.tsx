import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { inicioDe, sesionActual } from "@/lib/auth";
import { altasAbiertas } from "@/lib/config";
import { DIAS_PRUEBA, euros, PLANES, type Plan } from "@/lib/empresa/suscripcion";
import { Marca } from "@/components/Marca";
import { Icono } from "@/components/Iconos";
import { BotonDemo } from "@/components/BotonDemo";
import { PieLegal } from "@/components/PieLegal";
import { InstalarApp } from "@/components/InstalarApp";

export const metadata: Metadata = {
  title: { absolute: "Portea Piscinas · La app para empresas de mantenimiento de piscinas" },
  description: "Rutas de tus técnicos, parte de visita con fotos desde el móvil, aviso al propietario, libro de registro de Sanidad y facturas con Verifactu.",
};
export const dynamic = "force-dynamic";

const FUNCIONES: { icono: keyof typeof Icono; titulo: string; texto: string }[] = [
  { icono: "ruta", titulo: "Rutas por técnico y día", texto: "Asigna cada piscina a un técnico y a sus días de la semana. Ordena la ruta en el mapa y cada técnico ve en el móvil sus visitas de hoy, con Google Maps o Waze." },
  { icono: "parte", titulo: "Parte de visita en el móvil", texto: "Cloro, pH, temperatura y transparencia, tareas hechas, productos usados, fotos de antes y después y firma del cliente. Avisa si algo está fuera de rango." },
  { icono: "telefono", titulo: "Aviso al propietario", texto: "Al terminar, con un botón le envías al propietario por WhatsApp o correo un enlace con las fotos y las mediciones. Menos llamadas y clientes más tranquilos." },
  { icono: "piscina", titulo: "Libro de registro de Sanidad", texto: "Para piscinas comunitarias y de hotel: el libro de registro en PDF con los parámetros del Real Decreto 742/2013, listo para una inspección." },
  { icono: "producto", titulo: "Productos y almacén", texto: "Lo que se gasta en cada piscina se apunta en el parte, se cobra en la factura y se descuenta del almacén. Te avisa cuando hay que reponer." },
  { icono: "factura", titulo: "Facturas con Verifactu", texto: "Un clic y tienes las facturas del mes: cuota y productos de cada cliente, numeradas, con QR y registro de facturación. Te avisa de las vencidas." },
];

const PREGUNTAS: [string, string][] = [
  ["¿Hay que instalar algo?", "No hace falta. Funciona en el navegador del móvil y del ordenador, y se puede añadir a la pantalla de inicio del móvil como una app."],
  ["¿Mis datos los ve alguien más?", "No. Cada empresa solo ve sus datos. Se guardan en servidores de la Unión Europea (Frankfurt) con conexión cifrada."],
  ["¿Sirve para el libro de registro de Sanidad?", "Sí. Para piscinas de uso colectivo, cada parte de visita queda como registro de autocontrol y se descarga el libro en PDF del periodo que necesites."],
  ["¿Y Verifactu?", "Las facturas se numeran solas, no se pueden cambiar una vez emitidas y llevan su registro de facturación y su código QR, como pide la normativa."],
  ["¿Tengo que dar la tarjeta para probarla?", `No. La prueba de ${DIAS_PRUEBA} días es gratis y sin tarjeta. Y si quieres echar un vistazo antes, entra en la demo sin registrarte.`],
];

export default async function Inicio() {
  const s = await sesionActual();
  if (s) redirect(inicioDe(s));
  const alta = altasAbiertas();
  const Cta = () => (
    <div className="web-cta">
      {alta ? <Link className="boton" href="/alta">Prueba gratis {DIAS_PRUEBA} días</Link> : <a className="boton" href="mailto:hola@portealabs.com?subject=Quiero%20probar%20Portea%20Piscinas">Quiero probarla</a>}
      <BotonDemo texto="Ver demo" />
    </div>
  );
  return (
    <div className="web">
      <header className="web-barra">
        <Marca href="/" />
        <nav>
          <a href="#funciones">Funciones</a>
          <a href="#precios">Precios</a>
          <Link className="boton secundario pequeno" href="/login">Entrar</Link>
        </nav>
      </header>

      <section className="web-hero">
        <div>
          <p className="web-etiqueta">Para empresas y autónomos del mantenimiento de piscinas</p>
          <h1>Tus rutas, tus partes y tus facturas, en el móvil.</h1>
          <p className="web-intro">Organiza las visitas de tus técnicos, haz el parte con fotos en la propia piscina, avisa al propietario y factura a fin de mes. El libro de registro de Sanidad se rellena solo.</p>
          <Cta />
          <p className="suave pequeno">{DIAS_PRUEBA} días gratis · sin tarjeta · la demo no pide datos</p>
        </div>
        <div className="web-movil" aria-hidden="true">
          <div className="web-movil-pantalla">
            <div className="web-movil-cab"><span>Hoy · Martes</span><strong>6 piscinas</strong></div>
            {[["Hotel Mar Blau", "Palamós", "Parte hecho"], ["Casa Ferrer", "Calella", "Parte hecho"], ["Villa Becker", "Begur", "Siguiente"], ["Cala Rovira", "Sant Feliu", ""]].map(([n, m, e], i) => (
              <div key={n} className="web-parada">
                <span className="web-num">{i + 1}</span>
                <span><strong>{n}</strong><small>{m}</small></span>
                {e && <em className={e === "Parte hecho" ? "ok" : ""}>{e}</em>}
              </div>
            ))}
            <div className="web-medidas"><span>Cloro <b>1,2</b></span><span>pH <b>7,4</b></span><span>Agua <b>24 °C</b></span></div>
          </div>
        </div>
      </section>

      <section id="funciones" className="web-seccion">
        <h2>Todo lo que haces cada día, en un solo sitio</h2>
        <div className="web-funciones">
          {FUNCIONES.map((f) => {
            const I = Icono[f.icono];
            return (
              <article key={f.titulo} className="web-funcion">
                <span className="web-icono"><I /></span>
                <h3>{f.titulo}</h3>
                <p>{f.texto}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section id="precios" className="web-seccion">
        <h2>Precios claros</h2>
        <p className="suave">Prueba gratis {DIAS_PRUEBA} días con todo incluido. Después, el plan que te encaje. Sin permanencia.</p>
        <div className="precios">
          {(Object.keys(PLANES) as Plan[]).map((k) => (
            <div key={k} className="precio web-precio">
              <strong>{PLANES[k].nombre}</strong>
              <span className="importe">{euros(PLANES[k].precio)}</span> <span className="suave">/mes + IVA</span>
              <span className="suave" style={{ display: "block" }}>{PLANES[k].resumen}</span>
            </div>
          ))}
        </div>
        <Cta />
      </section>

      <section className="web-seccion">
        <h2>Preguntas frecuentes</h2>
        {PREGUNTAS.map(([p, r]) => (
          <details key={p} className="web-pregunta">
            <summary>{p}</summary>
            <p>{r}</p>
          </details>
        ))}
      </section>

      <section className="web-seccion web-final">
        <h2>¿La vemos en marcha?</h2>
        <p>Entra en la demo: una empresa de ejemplo de la Costa Brava con sus técnicos, rutas, partes y almacén. Solo para ti, sin registrarte.</p>
        <Cta />
        <p className="pequeno"><InstalarApp className="secundario pequeno" texto="Descargar la app en el móvil" /> · ¿Dudas? <a href="mailto:hola@portealabs.com">hola@portealabs.com</a></p>
      </section>

      <PieLegal />
    </div>
  );
}

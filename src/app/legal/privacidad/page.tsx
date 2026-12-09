import type { Metadata } from "next";
import { SUBENCARGADOS, titular } from "@/lib/legal";
import { Actualizado, Cif } from "../Titular";

export const metadata: Metadata = { title: "Privacidad" };

export default function Privacidad() {
  const t = titular();
  return (
    <>
      <h1>Política de privacidad</h1>
      <Actualizado />
      <p>Aquí explicamos qué datos personales tratamos, para qué y qué derechos tienes, según el Reglamento (UE) 2016/679 (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD).</p>

      <h2>1. Responsable</h2>
      <p>{t.nombre}, CIF <Cif />, {t.domicilio}. Correo: <a href={`mailto:${t.email}`}>{t.email}</a>.</p>

      <h2>2. Dos papeles distintos</h2>
      <ul>
        <li><strong>Somos responsables</strong> de los datos de las empresas que contratan {t.producto} y de sus usuarios (nombre, email, teléfono, datos de facturación), y de quien nos escribe o visita la web.</li>
        <li><strong>Somos encargados del tratamiento</strong> de los datos que cada empresa guarda en la aplicación sobre sus clientes y sus técnicos (propietarios de piscinas, direcciones, partes de visita, fotos, firmas, facturas). La responsable de esos datos es la empresa de mantenimiento, y los tratamos solo siguiendo sus instrucciones, según el <a href="/legal/encargo-tratamiento">contrato de encargo del tratamiento</a>. Si eres propietario de una piscina, dirígete a tu empresa de mantenimiento para ejercer tus derechos (si nos escribes, le pasaremos tu petición).</li>
      </ul>

      <h2>3. Qué datos tratamos como responsables, para qué y con qué base</h2>
      <table>
        <thead><tr><th>Finalidad</th><th>Datos</th><th>Base legal</th><th>Cuánto tiempo</th></tr></thead>
        <tbody>
          <tr><td>Dar el servicio: alta, acceso, soporte y avisos del servicio</td><td>Nombre, email, teléfono, contraseña (cifrada), empresa, NIF y dirección</td><td>Contrato (art. 6.1.b RGPD)</td><td>Mientras dure el contrato y luego el plazo para atender reclamaciones (hasta 5 años)</td></tr>
          <tr><td>Cobrar la suscripción y llevar la contabilidad</td><td>Datos de facturación y de pago (los de la tarjeta los guarda el proveedor de pagos, no nosotros)</td><td>Contrato y obligación legal (art. 6.1.b y c)</td><td>6 años (art. 30 del Código de Comercio) y 4 años a efectos fiscales</td></tr>
          <tr><td>Seguridad: evitar accesos indebidos y abusos</td><td>Registro de accesos, dirección IP, fechas</td><td>Interés legítimo (art. 6.1.f)</td><td>Hasta 12 meses</td></tr>
          <tr><td>Responder consultas y la demo</td><td>Lo que nos escribas; en la demo no pedimos datos</td><td>Consentimiento o medidas precontractuales (art. 6.1.a y b)</td><td>Lo necesario para responder, y hasta 1 año</td></tr>
        </tbody>
      </table>
      <p>No tomamos decisiones automatizadas con efectos jurídicos ni elaboramos perfiles. No usamos tus datos para publicidad de terceros.</p>

      <h2>4. A quién se los damos</h2>
      <p>No vendemos datos. Solo los ven los proveedores que necesitamos para dar el servicio, con contrato de encargo del tratamiento, y las administraciones cuando la ley lo exige (por ejemplo, la Agencia Tributaria).</p>
      <table>
        <thead><tr><th>Proveedor</th><th>Para qué</th><th>Dónde y con qué garantías</th></tr></thead>
        <tbody>
          {SUBENCARGADOS.map((s) => <tr key={s.nombre}><td>{s.nombre}</td><td>{s.servicio}</td><td>{s.garantia}</td></tr>)}
          <tr><td>Stripe Payments Europe Ltd.</td><td>Cobro de la suscripción (cuando se active)</td><td>Irlanda (UE). Los datos de la tarjeta los trata Stripe directamente.</td></tr>
        </tbody>
      </table>

      <h2>5. Tus derechos</h2>
      <p>Puedes pedir acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad de tus datos, y retirar tu consentimiento cuando lo hayas dado. Escríbenos a <a href={`mailto:${t.email}`}>{t.email}</a> indicando qué derecho ejerces; te responderemos en un mes como máximo. Si crees que no hemos atendido bien tu petición, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" target="_blank" rel="noopener">www.aepd.es</a>).</p>

      <h2>6. Seguridad</h2>
      <p>La aplicación funciona siempre con conexión cifrada (HTTPS). Las contraseñas se guardan cifradas con un algoritmo de un solo sentido. Cada empresa solo ve sus propios datos. Los datos se guardan en servidores de la Unión Europea, con copias de seguridad, y solo accede a ellos el personal que lo necesita.</p>

      <h2>7. Cambios</h2>
      <p>Si cambiamos esta política, lo diremos en esta página y, si el cambio es importante, avisaremos por correo a las empresas clientes.</p>
    </>
  );
}

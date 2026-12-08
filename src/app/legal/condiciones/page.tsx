import type { Metadata } from "next";
import { titular } from "@/lib/legal";
import { DIAS_MARGEN_IMPAGO, DIAS_PRUEBA, euros, PLANES, type Plan } from "@/lib/empresa/suscripcion";
import { Actualizado, Cif } from "../Titular";

export const metadata: Metadata = { title: "Condiciones generales" };

export default function Condiciones() {
  const t = titular();
  return (
    <>
      <h1>Condiciones generales de contratación</h1>
      <Actualizado />
      <h2>1. Partes y objeto</h2>
      <p>Estas condiciones regulan el uso de {t.producto}, una aplicación en la nube que presta {t.nombre} (CIF <Cif />, {t.domicilio}), en adelante «Portea Labs», a la empresa o profesional que se da de alta, en adelante «el Cliente». El servicio está pensado para empresas y profesionales del mantenimiento de piscinas, no para consumidores. Al darse de alta, la persona que lo hace declara que puede contratar en nombre del Cliente.</p>

      <h2>2. Qué incluye el servicio</h2>
      <p>Clientes y piscinas, rutas por técnico y día, parte de visita con mediciones, tareas, productos, fotos y firma, aviso al propietario, libro de registro en PDF según el Real Decreto 742/2013, control de productos y almacén, y facturación con registro de facturación (Verifactu). Podemos mejorar la aplicación y añadir o cambiar funciones, sin quitar lo esencial del plan contratado sin aviso previo.</p>

      <h2>3. Alta y prueba gratis</h2>
      <p>El alta incluye {DIAS_PRUEBA} días de prueba gratis, sin tarjeta y sin compromiso. Si al acabar la prueba el Cliente no contrata un plan, el acceso queda en pausa y los datos se guardan durante 90 días por si decide seguir; después se borran.</p>

      <h2>4. Planes y precios</h2>
      <ul>
        {(Object.keys(PLANES) as Plan[]).map((k) => <li key={k}><strong>{PLANES[k].nombre}:</strong> {euros(PLANES[k].precio)} al mes más IVA. {PLANES[k].resumen}.</li>)}
      </ul>
      <p>Los precios pueden cambiar. Avisaremos con al menos 30 días de antelación y el Cliente podrá darse de baja antes de que se aplique el nuevo precio.</p>

      <h2>5. Pago, renovación y baja</h2>
      <p>La suscripción se paga por meses adelantados con tarjeta, a través de nuestro proveedor de pagos, y se renueva sola cada mes. Emitiremos la factura de cada cobro. El Cliente puede darse de baja cuando quiera: la baja tiene efecto al final del mes ya pagado y no se devuelve la parte no usada. Si un cobro falla, el Cliente tiene {DIAS_MARGEN_IMPAGO} días para resolverlo antes de que se suspenda el acceso.</p>

      <h2>6. Obligaciones del Cliente</h2>
      <ul>
        <li>Dar datos ciertos y mantenerlos al día, y guardar en secreto las contraseñas de sus usuarios.</li>
        <li>Usar la aplicación de forma lícita y tener la base legal necesaria para los datos de sus clientes y técnicos que guarde en ella (por ejemplo, el permiso del cliente para hacer fotos en su casa o para enviarle avisos).</li>
        <li>Revisar sus mediciones y las medidas correctoras. La aplicación avisa según los valores del Real Decreto 742/2013, pero la responsabilidad del control del agua y del libro de registro es del Cliente y del titular de la piscina.</li>
        <li>Revisar sus facturas antes de emitirlas. El Cliente es el obligado tributario de las facturas que emite con la aplicación.</li>
      </ul>

      <h2>7. Facturación y Verifactu</h2>
      <p>{t.producto} es un sistema informático de facturación: numera las facturas de forma correlativa, genera los registros de facturación encadenados con su huella y el código QR, y no permite cambiar ni borrar una factura emitida (se corrige con una factura rectificativa o se anula, y queda registrado). Portea Labs, como productora del sistema, emite la declaración responsable que exige el Real Decreto 1007/2023. El envío de los registros a la Agencia Tributaria se activará cuando sea obligatorio o cuando el Cliente lo pida.</p>

      <h2>8. Datos del Cliente</h2>
      <p>Los datos que el Cliente guarda en la aplicación son suyos. Portea Labs los trata solo para prestar el servicio, como encargada del tratamiento, según el <a href="/legal/encargo-tratamiento">contrato de encargo del tratamiento</a>, que forma parte de estas condiciones. Al terminar el contrato, el Cliente puede pedir una copia de sus datos durante 90 días; después se borran, salvo lo que la ley obligue a conservar.</p>

      <h2>9. Disponibilidad y copias de seguridad</h2>
      <p>Hacemos lo razonable para que el servicio esté disponible siempre y se hacen copias de seguridad periódicas de la base de datos. Puede haber cortes breves por mantenimiento, que intentaremos hacer fuera del horario de trabajo y avisar con antelación cuando se puedan prever.</p>

      <h2>10. Responsabilidad</h2>
      <p>Portea Labs responde de prestar el servicio con diligencia. No responde de daños indirectos ni del lucro cesante, ni de los causados por un mal uso de la aplicación o por datos erróneos introducidos por el Cliente. Salvo dolo o culpa grave, la responsabilidad total de Portea Labs se limita a lo que el Cliente haya pagado en los 12 meses anteriores al hecho que la cause.</p>

      <h2>11. Suspensión</h2>
      <p>Podemos suspender el acceso si el Cliente no paga, si usa el servicio de forma ilícita o si pone en riesgo la seguridad del servicio o de otros clientes. Salvo urgencia, avisaremos antes.</p>

      <h2>12. Cambios en estas condiciones</h2>
      <p>Si cambiamos estas condiciones, avisaremos por correo con al menos 30 días de antelación. Si el Cliente no está de acuerdo, puede darse de baja antes de que se apliquen.</p>

      <h2>13. Ley y tribunales</h2>
      <p>Se aplica la ley española. Para cualquier conflicto, las partes se someten a los juzgados y tribunales de Girona.</p>
    </>
  );
}

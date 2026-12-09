import type { Metadata } from "next";
import { SUBENCARGADOS, titular } from "@/lib/legal";
import { Actualizado, Cif } from "../Titular";

export const metadata: Metadata = { title: "Encargo del tratamiento" };

export default function Encargo() {
  const t = titular();
  return (
    <>
      <h1>Contrato de encargo del tratamiento</h1>
      <Actualizado />
      <p>Este contrato cumple el artículo 28 del Reglamento (UE) 2016/679 (RGPD) y el artículo 33 de la Ley Orgánica 3/2018. Se acepta al darse de alta en {t.producto} y forma parte de las <a href="/legal/condiciones">condiciones generales</a>.</p>

      <h2>1. Partes</h2>
      <ul>
        <li><strong>Responsable del tratamiento:</strong> la empresa o profesional que se da de alta en {t.producto} (el «Cliente»).</li>
        <li><strong>Encargado del tratamiento:</strong> {t.nombre}, CIF <Cif />, {t.domicilio}, correo <a href={`mailto:${t.email}`}>{t.email}</a> («Portea Labs»).</li>
      </ul>

      <h2>2. Objeto, duración, naturaleza y finalidad</h2>
      <p>Portea Labs trata los datos personales que el Cliente guarda en {t.producto} solo para prestarle el servicio contratado: guardarlos, mostrarlos, generar partes, libros de registro, avisos y facturas, y hacer copias de seguridad. El encargo dura lo mismo que el contrato del servicio.</p>

      <h2>3. Datos e interesados</h2>
      <table>
        <tbody>
          <tr><th>Interesados</th><td>Clientes del Cliente (propietarios de piscinas, comunidades, hoteles y sus contactos) y personal del Cliente (técnicos y usuarios).</td></tr>
          <tr><th>Datos</th><td>Identificativos y de contacto (nombre, NIF, teléfono, email, dirección), dirección y datos de la piscina, partes de visita (fechas, mediciones, tareas, productos, observaciones), fotos de las piscinas y del equipo, firma del cliente, datos de facturación y cuenta bancaria (IBAN) y datos de acceso de los usuarios.</td></tr>
          <tr><th>Categorías especiales</th><td>Ninguna. El Cliente no debe guardar en la aplicación datos de salud ni otras categorías especiales (art. 9 RGPD).</td></tr>
        </tbody>
      </table>

      <h2>4. Obligaciones de Portea Labs</h2>
      <ol>
        <li>Tratar los datos solo siguiendo las instrucciones documentadas del Cliente, que son este contrato y el uso que el Cliente hace de la aplicación. Si una instrucción infringe la normativa, avisará al Cliente.</li>
        <li>No usar los datos para fines propios ni comunicarlos a terceros, salvo a los subencargados del punto 6 o cuando lo exija la ley.</li>
        <li>Garantizar que las personas autorizadas a tratar los datos se han comprometido a guardar confidencialidad.</li>
        <li>Aplicar las medidas de seguridad del punto 5 (art. 32 RGPD).</li>
        <li>Ayudar al Cliente a atender las peticiones de los interesados (acceso, rectificación, supresión, oposición, limitación y portabilidad). Si un interesado se dirige a Portea Labs, se lo pasará al Cliente en 5 días hábiles como máximo.</li>
        <li>Avisar al Cliente sin dilación indebida, y en todo caso en 48 horas desde que tenga constancia, de cualquier violación de seguridad que afecte a sus datos, con la información disponible para que el Cliente pueda notificarla a la autoridad y a los interesados si procede.</li>
        <li>Ayudar al Cliente, cuando sea necesario, en las evaluaciones de impacto y consultas previas.</li>
        <li>Llevar el registro de actividades de tratamiento como encargado (art. 30.2 RGPD).</li>
        <li>Poner a disposición del Cliente la información necesaria para demostrar que cumple este contrato y permitir auditorías razonables, avisadas con 30 días de antelación y a cargo del Cliente.</li>
      </ol>

      <h2>5. Medidas de seguridad</h2>
      <ul>
        <li>Conexión cifrada (HTTPS/TLS) en todo el servicio.</li>
        <li>Contraseñas guardadas con un algoritmo de cifrado de un solo sentido y sesiones que caducan.</li>
        <li>Separación de los datos de cada empresa: cada consulta queda limitada a la empresa del usuario.</li>
        <li>Fotos, firmas y documentos en almacenamiento privado; las páginas para el propietario usan enlaces secretos que no muestran la firma.</li>
        <li>Partes de visita y facturas emitidas que no se pueden modificar ni borrar.</li>
        <li>Servidores y base de datos en la Unión Europea (Frankfurt), con copias de seguridad.</li>
        <li>Acceso del personal de Portea Labs solo cuando es necesario para dar soporte o mantener el servicio.</li>
      </ul>

      <h2>6. Subencargados</h2>
      <p>El Cliente autoriza a Portea Labs a usar estos subencargados, con los que tiene firmados contratos con las mismas obligaciones de protección de datos:</p>
      <table>
        <thead><tr><th>Subencargado</th><th>Servicio</th><th>Ubicación y garantías</th></tr></thead>
        <tbody>{SUBENCARGADOS.map((s) => <tr key={s.nombre}><td>{s.nombre}</td><td>{s.servicio}</td><td>{s.garantia}</td></tr>)}</tbody>
      </table>
      <p>Portea Labs avisará al Cliente por correo de cualquier cambio de subencargados con 30 días de antelación. El Cliente puede oponerse por motivos razonables; si no se llega a un acuerdo, puede darse de baja sin penalización.</p>

      <h2>7. Obligaciones del Cliente</h2>
      <ul>
        <li>Tener una base legal para tratar los datos de sus clientes y técnicos e informarles como exige el RGPD.</li>
        <li>Introducir en la aplicación solo los datos necesarios.</li>
        <li>Velar por que sus usuarios guarden en secreto sus contraseñas y dar de baja a quien ya no deba tener acceso.</li>
      </ul>

      <h2>8. Fin del encargo</h2>
      <p>Al terminar el contrato, el Cliente puede descargar o pedir una copia de sus datos durante 90 días. Pasado ese plazo, Portea Labs los borrará, también de las copias de seguridad cuando estas caduquen, salvo los que deba conservar bloqueados por obligación legal (por ejemplo, los registros de facturación).</p>

      <h2>9. Ley aplicable</h2>
      <p>Se aplica la ley española y, para cualquier conflicto, las partes se someten a los juzgados y tribunales de Girona.</p>
    </>
  );
}

import type { Metadata } from "next";
import { titular } from "@/lib/legal";
import { Actualizado, Cif } from "../Titular";

export const metadata: Metadata = { title: "Aviso legal" };

export default function AvisoLegal() {
  const t = titular();
  return (
    <>
      <h1>Aviso legal</h1>
      <Actualizado />
      <h2>1. Quiénes somos</h2>
      <p>En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE), estos son los datos del titular de {t.web} y de la aplicación {t.producto}:</p>
      <ul>
        <li><strong>Titular:</strong> {t.nombre}</li>
        <li><strong>CIF:</strong> <Cif /></li>
        <li><strong>Domicilio:</strong> {t.domicilio}</li>
        <li><strong>Correo electrónico:</strong> <a href={`mailto:${t.email}`}>{t.email}</a></li>
        <li><strong>Datos registrales:</strong> {t.registro}</li>
      </ul>
      <h2>2. Objeto</h2>
      <p>{t.producto} es una aplicación para empresas y profesionales del mantenimiento de piscinas: rutas, partes de visita, libro de registro, productos y facturación. Este aviso regula el acceso a la web y a la aplicación. La contratación del servicio se rige además por las <a href="/legal/condiciones">condiciones generales</a>.</p>
      <h2>3. Uso de la web y de la aplicación</h2>
      <p>Quien usa la web se compromete a hacerlo de forma lícita y a no dañar, inutilizar o sobrecargar el servicio, ni intentar acceder a datos de otras empresas. Podemos suspender el acceso de quien incumpla estas normas.</p>
      <h2>4. Propiedad intelectual</h2>
      <p>El código, el diseño, los textos, los logotipos y la marca {t.producto} son de {t.nombre} o tiene licencia para usarlos. No se pueden copiar, distribuir ni transformar sin permiso por escrito. Los datos que cada empresa introduce en la aplicación son suyos.</p>
      <h2>5. Responsabilidad</h2>
      <p>Trabajamos para que la web y la aplicación funcionen sin interrupciones y sin errores, pero no podemos garantizarlo en todo momento. No respondemos de los daños causados por un uso indebido, por fallos de terceros (proveedores de internet, de alojamiento o de telecomunicaciones) ni por causas de fuerza mayor. Los valores de referencia del agua que muestra la aplicación siguen el Real Decreto 742/2013; la empresa usuaria sigue siendo responsable de sus mediciones y de las medidas que tome.</p>
      <h2>6. Enlaces</h2>
      <p>La aplicación puede enlazar con servicios de terceros (Google Maps, Waze, WhatsApp, correo). No controlamos esos servicios ni respondemos de su contenido.</p>
      <h2>7. Protección de datos y cookies</h2>
      <p>Lo explicamos en la <a href="/legal/privacidad">política de privacidad</a> y en la <a href="/legal/cookies">política de cookies</a>.</p>
      <h2>8. Ley aplicable</h2>
      <p>Se aplica la ley española. Para cualquier conflicto, las partes se someten a los juzgados y tribunales de Girona, salvo que la ley disponga otro fuero.</p>
    </>
  );
}

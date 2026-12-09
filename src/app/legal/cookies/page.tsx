import type { Metadata } from "next";
import { titular } from "@/lib/legal";
import { Actualizado } from "../Titular";

export const metadata: Metadata = { title: "Cookies" };

export default function Cookies() {
  const t = titular();
  return (
    <>
      <h1>Política de cookies</h1>
      <Actualizado />
      <p>{t.producto} solo usa una cookie técnica, necesaria para que la aplicación funcione. Por eso no te pedimos consentimiento ni mostramos un aviso de cookies (artículo 22.2 de la LSSI-CE).</p>
      <table>
        <thead><tr><th>Cookie</th><th>Para qué sirve</th><th>Duración</th><th>De quién es</th></tr></thead>
        <tbody>
          <tr><td>sesion_piscinas</td><td>Mantener la sesión abierta después de entrar con tu email y contraseña.</td><td>Hasta que sales, o como máximo 12 horas</td><td>{t.nombre}</td></tr>
        </tbody>
      </table>
      <h2>Estadísticas sin cookies</h2>
      <p>Contamos las visitas a la web con Vercel Web Analytics, que no usa cookies ni guarda datos que te identifiquen: solo cifras de conjunto, como páginas vistas o el país.</p>
      <h2>Cómo borrarlas</h2>
      <p>Puedes borrar la cookie desde la configuración de tu navegador. Si lo haces, tendrás que volver a entrar en la aplicación.</p>
      <p>Si cambiamos las cookies que usamos, actualizaremos esta página y, si hiciera falta, te pediremos permiso.</p>
    </>
  );
}

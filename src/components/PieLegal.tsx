import Link from "next/link";

/** Pie con los textos legales (web, entrar, alta y página del propietario). */
export function PieLegal() {
  return (
    <footer className="pie">
      <nav className="pie-enlaces" aria-label="Textos legales">
        <Link href="/legal/aviso-legal">Aviso legal</Link>
        <Link href="/legal/privacidad">Privacidad</Link>
        <Link href="/legal/cookies">Cookies</Link>
        <Link href="/legal/condiciones">Condiciones</Link>
        <Link href="/legal/encargo-tratamiento">Encargo del tratamiento</Link>
      </nav>
      © {new Date().getFullYear()} PORTEA LABS SL · Portea Piscinas
    </footer>
  );
}

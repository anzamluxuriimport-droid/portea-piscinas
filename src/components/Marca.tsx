import Link from "next/link";

export function Marca({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="marca">
      <img src="/icono.svg" alt="" width={34} height={34} />
      <span>
        Portea Piscinas
        <small>Mantenimiento de piscinas</small>
      </span>
    </Link>
  );
}

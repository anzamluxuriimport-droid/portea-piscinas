import Link from "next/link";
import { OFICINA, requerir } from "@/lib/auth";
import { salir } from "@/lib/acciones-comunes";
import { accesoEmpresa } from "@/lib/empresa/acceso";
import { Menu, type Grupo } from "@/components/Menu";
import { Marca } from "@/components/Marca";
import { InstalarApp } from "@/components/InstalarApp";
import { esDemo } from "@/lib/empresa/es-demo";
import { HORAS_DEMO } from "@/lib/empresa/demo";
import { db } from "@/lib/db";
import { aInputMadrid, fechaMadrid } from "@/lib/formularios";
import { centDe, euros } from "@/lib/facturacion/importes";

export default async function LayoutOficina({ children }: { children: React.ReactNode }) {
  const s = await requerir(...OFICINA);
  const a = await accesoEmpresa(s.empresaId);
  const demo = await esDemo(s.empresaId);
  const inicioHoy = fechaMadrid(aInputMadrid(new Date(), true))!;
  const vencidas = await db.factura.aggregate({
    where: { estado: "EMITIDA", tipo: { not: "R4" }, cobradaEn: null, vencimiento: { lt: inicioHoy } },
    _sum: { total: true },
    _count: true,
  });
  const grupos: Grupo[] = [
    {
      titulo: "Trabajo",
      enlaces: [
        { href: "/panel", texto: "Panel", icono: "panel" },
        { href: "/rutas", texto: "Rutas", icono: "ruta" },
        { href: "/visitas", texto: "Visitas", icono: "parte" },
        { href: "/facturas", texto: "Facturas", icono: "factura" },
        ...(s.tecnicoId ? [{ href: "/tecnico", texto: "Mi ruta de hoy", icono: "navegar" as const }] : []),
      ],
    },
    {
      titulo: "Datos",
      enlaces: [
        { href: "/piscinas", texto: "Piscinas", icono: "piscina" },
        { href: "/clientes", texto: "Clientes", icono: "clientes" },
        { href: "/tecnicos", texto: "Técnicos", icono: "tecnicos" },
        { href: "/productos", texto: "Productos", icono: "producto" },
      ],
    },
    {
      titulo: "Empresa",
      enlaces: [
        { href: "/empresa", texto: "Empresa", icono: "empresa" },
        ...(s.rol === "ADMIN" ? [{ href: "/usuarios", texto: "Usuarios", icono: "usuarios" as const }] : []),
      ],
    },
  ];
  return (
    <>
      <header className="barra">
        <div className="barra-interior">
          <Marca href="/panel" />
          <div className="sesion ocultar-escritorio" style={{ marginLeft: "auto" }}>
            <InstalarApp />
            <form action={salir}><button className="secundario pequeno" type="submit">Salir</button></form>
          </div>
        </div>
        <Menu grupos={grupos} />
        <div className="sesion solo-escritorio">
          <span>{s.nombre}</span>
          <InstalarApp className="secundario pequeno" />
          <form action={salir}><button className="secundario pequeno" type="submit" style={{ width: "100%" }}>Salir</button></form>
        </div>
      </header>
      <div className="columna">
        {demo && (
          <div className="franja" role="note">
            Estás en la <strong>demo</strong>: datos inventados, solo para ti, durante {HORAS_DEMO} horas. Toca lo que quieras.{" "}
            <Link href="/alta">Prueba gratis 30 días con tus datos</Link>
          </div>
        )}
        {a.tipo === "prueba" && !demo && (
          <div className="franja" role="note">
            Prueba gratis: te quedan <strong>{a.dias} {a.dias === 1 ? "día" : "días"}</strong>.{" "}
            {s.rol === "ADMIN" && <Link href="/suscripcion">Ver planes</Link>}
          </div>
        )}
        {a.tipo === "impagada" && (
          <div className="franja" role="alert">
            No se ha podido cobrar la suscripción. {s.rol === "ADMIN" ? <Link href="/suscripcion">Revisar</Link> : "Avisa a la administración."}
          </div>
        )}
        {vencidas._count > 0 && (
          <div className="franja alerta" role="alert">
            Tienes <strong>{vencidas._count} {vencidas._count === 1 ? "factura vencida" : "facturas vencidas"}</strong> sin cobrar ({euros(centDe(vencidas._sum.total))}).{" "}
            <Link href="/facturas?vencidas=1">Ver facturas vencidas</Link>
          </div>
        )}
        <main className="contenedor">{children}</main>
        <footer className="pie">© 2026 Portea Labs SL · Portea Piscinas</footer>
      </div>
    </>
  );
}

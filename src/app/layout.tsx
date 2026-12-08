import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--fuente-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Portea Piscinas", template: "%s · Portea Piscinas" },
  description: "Rutas, partes de visita y libro de registro para empresas de mantenimiento de piscinas",
  // la app es privada: no sale en buscadores
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icono.svg", apple: "/apple-touch-icon.png" },
  authors: [{ name: "Portea Labs SL" }],
  appleWebApp: { capable: true, title: "Piscinas", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#EE6A1F", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.variable}>
      <body>
        {children}
        {/* Contador de visitas de Vercel (Web Analytics): sin cookies, no pide aviso de cookies. */}
        <Analytics />
      </body>
    </html>
  );
}

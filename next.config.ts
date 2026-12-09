import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // no se publican los mapas del código ni se anuncia la tecnología usada
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  serverExternalPackages: ["pg", "@prisma/adapter-pg"],
  // fotos del parte de visita (el móvil las reduce antes de enviarlas); Vercel admite hasta 4,5 MB por petición
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;

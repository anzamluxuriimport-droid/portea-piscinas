-- Multiempresa: un alta sin empresa falla (la app siempre la pone; ver src/lib/empresa/alcance.ts).
CREATE OR REPLACE FUNCTION falta_empresa() RETURNS integer AS $$
BEGIN
  RAISE EXCEPTION 'Falta la empresa (empresaId)';
END;
$$ LANGUAGE plpgsql;

-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('ADMIN', 'OFICINA', 'TECNICO');

-- CreateEnum
CREATE TYPE "EstadoSuscripcion" AS ENUM ('SIN', 'ACTIVA', 'IMPAGADA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('AUTONOMO', 'EQUIPO');

-- CreateEnum
CREATE TYPE "TipoCliente" AS ENUM ('PARTICULAR', 'COMUNIDAD', 'HOTEL', 'EMPRESA');

-- CreateEnum
CREATE TYPE "CanalAviso" AS ENUM ('WHATSAPP', 'EMAIL', 'NINGUNO');

-- CreateEnum
CREATE TYPE "TipoPiscina" AS ENUM ('PRIVADA', 'COMUNITARIA', 'HOTEL', 'PUBLICA');

-- CreateEnum
CREATE TYPE "Tratamiento" AS ENUM ('CLORO', 'SAL', 'BROMO', 'OXIGENO', 'OTRO');

-- CreateEnum
CREATE TYPE "Ubicacion" AS ENUM ('EXTERIOR', 'INTERIOR');

-- CreateTable
CREATE TABLE "Empresa" (
    "id" SERIAL NOT NULL,
    "razonSocial" TEXT NOT NULL,
    "nif" TEXT NOT NULL,
    "direccion" TEXT NOT NULL,
    "codigoPostal" TEXT NOT NULL,
    "municipio" TEXT NOT NULL,
    "provincia" TEXT NOT NULL,
    "pais" TEXT NOT NULL DEFAULT 'ES',
    "telefono" TEXT,
    "email" TEXT,
    "latitud" DOUBLE PRECISION,
    "longitud" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "plan" "Plan" NOT NULL DEFAULT 'AUTONOMO',
    "pruebaHasta" TIMESTAMP(3),
    "suscripcion" "EstadoSuscripcion" NOT NULL DEFAULT 'SIN',
    "pagadoHasta" TIMESTAMP(3),
    "stripeClienteId" TEXT,
    "stripeSuscripcionId" TEXT,
    "condicionesAceptadasEn" TIMESTAMP(3),
    "condicionesVersion" TEXT,
    "encargoAceptadoEn" TIMESTAMP(3),
    "encargoVersion" TEXT,

    CONSTRAINT "Empresa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "caducaEn" TIMESTAMP(3),
    "ultimoAcceso" TIMESTAMP(3),
    "tecnicoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tecnico" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "telefono" TEXT,
    "color" TEXT NOT NULL DEFAULT '#EE6A1F',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tecnico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cliente" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "tipo" "TipoCliente" NOT NULL DEFAULT 'PARTICULAR',
    "nombre" TEXT NOT NULL,
    "nif" TEXT,
    "contacto" TEXT,
    "telefono" TEXT,
    "email" TEXT,
    "avisoPor" "CanalAviso" NOT NULL DEFAULT 'WHATSAPP',
    "direccion" TEXT,
    "codigoPostal" TEXT,
    "municipio" TEXT,
    "provincia" TEXT,
    "notas" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Piscina" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoPiscina" NOT NULL DEFAULT 'PRIVADA',
    "ubicacion" "Ubicacion" NOT NULL DEFAULT 'EXTERIOR',
    "direccion" TEXT NOT NULL,
    "codigoPostal" TEXT NOT NULL,
    "municipio" TEXT NOT NULL,
    "provincia" TEXT NOT NULL,
    "latitud" DOUBLE PRECISION,
    "longitud" DOUBLE PRECISION,
    "volumenM3" DECIMAL(8,1),
    "tratamiento" "Tratamiento" NOT NULL DEFAULT 'CLORO',
    "equipo" TEXT,
    "acceso" TEXT,
    "precioMensual" DECIMAL(10,2),
    "notas" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Piscina_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParadaRuta" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "piscinaId" TEXT NOT NULL,
    "tecnicoId" TEXT NOT NULL,
    "diaSemana" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParadaRuta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Empresa_stripeClienteId_key" ON "Empresa"("stripeClienteId");

-- CreateIndex
CREATE UNIQUE INDEX "Empresa_stripeSuscripcionId_key" ON "Empresa"("stripeSuscripcionId");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_tecnicoId_key" ON "Usuario"("tecnicoId");

-- CreateIndex
CREATE INDEX "Usuario_empresaId_idx" ON "Usuario"("empresaId");

-- CreateIndex
CREATE INDEX "Tecnico_empresaId_idx" ON "Tecnico"("empresaId");

-- CreateIndex
CREATE INDEX "Cliente_empresaId_nombre_idx" ON "Cliente"("empresaId", "nombre");

-- CreateIndex
CREATE INDEX "Piscina_empresaId_clienteId_idx" ON "Piscina"("empresaId", "clienteId");

-- CreateIndex
CREATE INDEX "ParadaRuta_empresaId_tecnicoId_diaSemana_orden_idx" ON "ParadaRuta"("empresaId", "tecnicoId", "diaSemana", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "ParadaRuta_piscinaId_diaSemana_key" ON "ParadaRuta"("piscinaId", "diaSemana");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_tecnicoId_fkey" FOREIGN KEY ("tecnicoId") REFERENCES "Tecnico"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tecnico" ADD CONSTRAINT "Tecnico_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cliente" ADD CONSTRAINT "Cliente_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Piscina" ADD CONSTRAINT "Piscina_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Piscina" ADD CONSTRAINT "Piscina_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParadaRuta" ADD CONSTRAINT "ParadaRuta_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParadaRuta" ADD CONSTRAINT "ParadaRuta_piscinaId_fkey" FOREIGN KEY ("piscinaId") REFERENCES "Piscina"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParadaRuta" ADD CONSTRAINT "ParadaRuta_tecnicoId_fkey" FOREIGN KEY ("tecnicoId") REFERENCES "Tecnico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Día de la semana ISO: 1 = lunes … 7 = domingo
ALTER TABLE "ParadaRuta" ADD CONSTRAINT "ParadaRuta_diaSemana_check" CHECK ("diaSemana" BETWEEN 1 AND 7);

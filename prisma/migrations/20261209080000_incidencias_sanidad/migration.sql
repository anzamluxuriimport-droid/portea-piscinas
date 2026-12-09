-- CreateEnum
CREATE TYPE "TipoIncidencia" AS ENUM ('AHOGAMIENTO', 'AHOGAMIENTO_MUERTE', 'LESION_MEDULAR', 'TRAUMATISMO_CRANEAL', 'QUEMADURA_GRAVE', 'ELECTROCUCION', 'INTOXICACION_QUIMICA', 'OTRA');

-- CreateEnum
CREATE TYPE "AccionIncidencia" AS ENUM ('SIN_CIERRE', 'CIERRE_TEMPORAL', 'CIERRE_DEFINITIVO');

-- CreateEnum
CREATE TYPE "Sexo" AS ENUM ('HOMBRE', 'MUJER', 'VARIOS');

-- CreateTable
CREATE TABLE "Incidencia" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "piscinaId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "tipo" "TipoIncidencia" NOT NULL,
    "otraDescripcion" TEXT,
    "afectados" INTEGER NOT NULL DEFAULT 1,
    "sexo" "Sexo",
    "edad" TEXT,
    "accion" "AccionIncidencia" NOT NULL DEFAULT 'SIN_CIERRE',
    "descripcion" TEXT,
    "medidas" TEXT,
    "notificadaEn" TIMESTAMP(3),
    "notificadaA" TEXT,
    "creadoPorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Incidencia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Incidencia_empresaId_piscinaId_fecha_idx" ON "Incidencia"("empresaId", "piscinaId", "fecha");

-- CreateIndex
CREATE INDEX "Incidencia_empresaId_notificadaEn_idx" ON "Incidencia"("empresaId", "notificadaEn");

-- AddForeignKey
ALTER TABLE "Incidencia" ADD CONSTRAINT "Incidencia_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Incidencia" ADD CONSTRAINT "Incidencia_piscinaId_fkey" FOREIGN KEY ("piscinaId") REFERENCES "Piscina"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Incidencia" ADD CONSTRAINT "Incidencia_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- La tabla nueva tampoco se expone por la API pública de Supabase.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    ALTER TABLE "Incidencia" ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON "Incidencia" FROM anon, authenticated;
  END IF;
END $$;

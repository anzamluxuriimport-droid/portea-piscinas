-- CreateEnum
CREATE TYPE "TipoMovimientoStock" AS ENUM ('ENTRADA', 'AJUSTE');

-- AlterTable
ALTER TABLE "Empresa" ADD COLUMN "demo" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Producto" ADD COLUMN     "controlStock" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "stockDesde" TIMESTAMP(3),
ADD COLUMN     "stockMinimo" DECIMAL(10,3);

-- CreateTable
CREATE TABLE "MovimientoStock" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "tipo" "TipoMovimientoStock" NOT NULL,
    "cantidad" DECIMAL(10,3) NOT NULL,
    "nota" TEXT,
    "apuntadoPor" TEXT,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MovimientoStock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FotoPiscina" (
    "id" TEXT NOT NULL,
    "piscinaId" TEXT NOT NULL,
    "ruta" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "descripcion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FotoPiscina_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MovimientoStock_empresaId_productoId_idx" ON "MovimientoStock"("empresaId", "productoId");

-- CreateIndex
CREATE INDEX "FotoPiscina_piscinaId_idx" ON "FotoPiscina"("piscinaId");

-- AddForeignKey
ALTER TABLE "MovimientoStock" ADD CONSTRAINT "MovimientoStock_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoStock" ADD CONSTRAINT "MovimientoStock_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FotoPiscina" ADD CONSTRAINT "FotoPiscina_piscinaId_fkey" FOREIGN KEY ("piscinaId") REFERENCES "Piscina"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Las tablas nuevas tampoco se exponen por la API pública de Supabase.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    ALTER TABLE "MovimientoStock" ENABLE ROW LEVEL SECURITY;
    ALTER TABLE "FotoPiscina" ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON "MovimientoStock", "FotoPiscina" FROM anon, authenticated;
  END IF;
END $$;

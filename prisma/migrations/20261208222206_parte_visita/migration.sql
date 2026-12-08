-- CreateEnum
CREATE TYPE "MomentoFoto" AS ENUM ('ANTES', 'DESPUES');

-- AlterTable
ALTER TABLE "Piscina" ADD COLUMN     "climatizada" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Producto" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "unidad" TEXT NOT NULL DEFAULT 'kg',
    "precio" DECIMAL(10,2),
    "ivaPct" DECIMAL(4,2) NOT NULL DEFAULT 21,
    "facturable" BOOLEAN NOT NULL DEFAULT true,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Visita" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "piscinaId" TEXT NOT NULL,
    "tecnicoId" TEXT,
    "creadoPorId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cloroLibre" DOUBLE PRECISION,
    "cloroCombinado" DOUBLE PRECISION,
    "bromo" DOUBLE PRECISION,
    "ph" DOUBLE PRECISION,
    "temperatura" DOUBLE PRECISION,
    "turbidez" DOUBLE PRECISION,
    "isocianurico" DOUBLE PRECISION,
    "redox" DOUBLE PRECISION,
    "sal" DOUBLE PRECISION,
    "humedadAire" DOUBLE PRECISION,
    "temperaturaAire" DOUBLE PRECISION,
    "transparente" BOOLEAN,
    "tareas" TEXT[],
    "observaciones" TEXT,
    "medidasCorrectoras" TEXT,
    "fueraDeRango" BOOLEAN NOT NULL DEFAULT false,
    "cierre" BOOLEAN NOT NULL DEFAULT false,
    "firmaNombre" TEXT,
    "firmaRuta" TEXT,
    "token" TEXT NOT NULL,
    "avisoEnviadoEn" TIMESTAMP(3),
    "avisoCanal" TEXT,
    "anuladaEn" TIMESTAMP(3),
    "anuladaMotivo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Visita_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FotoVisita" (
    "id" TEXT NOT NULL,
    "visitaId" TEXT NOT NULL,
    "momento" "MomentoFoto" NOT NULL,
    "ruta" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FotoVisita_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductoVisita" (
    "id" TEXT NOT NULL,
    "visitaId" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "cantidad" DECIMAL(10,3) NOT NULL,
    "precio" DECIMAL(10,2),
    "ivaPct" DECIMAL(4,2) NOT NULL,
    "facturable" BOOLEAN NOT NULL,

    CONSTRAINT "ProductoVisita_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Producto_empresaId_nombre_idx" ON "Producto"("empresaId", "nombre");

-- CreateIndex
CREATE UNIQUE INDEX "Visita_token_key" ON "Visita"("token");

-- CreateIndex
CREATE INDEX "Visita_empresaId_fecha_idx" ON "Visita"("empresaId", "fecha");

-- CreateIndex
CREATE INDEX "Visita_empresaId_piscinaId_fecha_idx" ON "Visita"("empresaId", "piscinaId", "fecha");

-- CreateIndex
CREATE INDEX "FotoVisita_visitaId_idx" ON "FotoVisita"("visitaId");

-- CreateIndex
CREATE INDEX "ProductoVisita_visitaId_idx" ON "ProductoVisita"("visitaId");

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visita" ADD CONSTRAINT "Visita_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visita" ADD CONSTRAINT "Visita_piscinaId_fkey" FOREIGN KEY ("piscinaId") REFERENCES "Piscina"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visita" ADD CONSTRAINT "Visita_tecnicoId_fkey" FOREIGN KEY ("tecnicoId") REFERENCES "Tecnico"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Visita" ADD CONSTRAINT "Visita_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FotoVisita" ADD CONSTRAINT "FotoVisita_visitaId_fkey" FOREIGN KEY ("visitaId") REFERENCES "Visita"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductoVisita" ADD CONSTRAINT "ProductoVisita_visitaId_fkey" FOREIGN KEY ("visitaId") REFERENCES "Visita"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductoVisita" ADD CONSTRAINT "ProductoVisita_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- El parte cerrado es el registro de autocontrol (RD 742/2013, art. 4.3): no se borra ni se cambian sus mediciones.
-- Solo se puede anular (con motivo) o apuntar el envío del aviso al propietario.
CREATE OR REPLACE FUNCTION visita_inalterable() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Un parte de visita no se puede borrar: anúlalo con un motivo';
  END IF;
  IF (NEW."empresaId", NEW."piscinaId", NEW."fecha", NEW."cloroLibre", NEW."cloroCombinado", NEW."bromo", NEW."ph", NEW."temperatura",
      NEW."turbidez", NEW."isocianurico", NEW."redox", NEW."sal", NEW."humedadAire", NEW."temperaturaAire", NEW."transparente",
      NEW."tareas", NEW."observaciones", NEW."medidasCorrectoras", NEW."token")
     IS DISTINCT FROM
     (OLD."empresaId", OLD."piscinaId", OLD."fecha", OLD."cloroLibre", OLD."cloroCombinado", OLD."bromo", OLD."ph", OLD."temperatura",
      OLD."turbidez", OLD."isocianurico", OLD."redox", OLD."sal", OLD."humedadAire", OLD."temperaturaAire", OLD."transparente",
      OLD."tareas", OLD."observaciones", OLD."medidasCorrectoras", OLD."token") THEN
    RAISE EXCEPTION 'Un parte de visita cerrado no se puede modificar: anúlalo y haz uno nuevo';
  END IF;
  IF OLD."anuladaEn" IS NOT NULL AND NEW."anuladaEn" IS DISTINCT FROM OLD."anuladaEn" THEN
    RAISE EXCEPTION 'Un parte anulado no se puede recuperar';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER visita_inalterable BEFORE UPDATE OR DELETE ON "Visita" FOR EACH ROW EXECUTE FUNCTION visita_inalterable();

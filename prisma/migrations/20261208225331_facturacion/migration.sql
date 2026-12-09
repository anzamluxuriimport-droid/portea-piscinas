-- CreateEnum
CREATE TYPE "EstadoFactura" AS ENUM ('BORRADOR', 'EMITIDA', 'ANULADA');

-- CreateEnum
CREATE TYPE "TipoFactura" AS ENUM ('F1', 'F2', 'R4');

-- CreateEnum
CREATE TYPE "TipoLinea" AS ENUM ('CUOTA', 'PRODUCTO', 'OTRO');

-- CreateEnum
CREATE TYPE "TipoRegistroVerifactu" AS ENUM ('ALTA', 'ANULACION');

-- CreateEnum
CREATE TYPE "EstadoEnvioVerifactu" AS ENUM ('PENDIENTE', 'CORRECTO', 'ACEPTADO_CON_ERRORES', 'INCORRECTO');

-- AlterTable
ALTER TABLE "Cliente" ADD COLUMN     "formaPago" TEXT,
ADD COLUMN     "iban" TEXT;

-- AlterTable
ALTER TABLE "ProductoVisita" ADD COLUMN     "lineaFacturaId" TEXT;

-- CreateTable
CREATE TABLE "SerieFactura" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "codigo" TEXT NOT NULL,
    "ultimoNumero" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SerieFactura_pkey" PRIMARY KEY ("empresaId","codigo")
);

-- CreateTable
CREATE TABLE "Factura" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "estado" "EstadoFactura" NOT NULL DEFAULT 'BORRADOR',
    "tipo" "TipoFactura" NOT NULL DEFAULT 'F1',
    "numSerie" TEXT,
    "serie" TEXT,
    "numero" INTEGER,
    "clienteId" TEXT NOT NULL,
    "clienteNombre" TEXT,
    "clienteNif" TEXT,
    "clienteDireccion" TEXT,
    "periodo" TEXT,
    "fechaExpedicion" TIMESTAMP(3),
    "fechaOperacion" TIMESTAMP(3),
    "base" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "cuota" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "descripcion" TEXT NOT NULL DEFAULT 'Mantenimiento de piscina',
    "observaciones" TEXT,
    "formaPago" TEXT,
    "vencimiento" TIMESTAMP(3),
    "rectificadaId" TEXT,
    "motivoRectificacion" TEXT,
    "motivoAnulacion" TEXT,
    "rutaPdf" TEXT,
    "cobradaEn" TIMESTAMP(3),
    "creadoPorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Factura_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LineaFactura" (
    "id" TEXT NOT NULL,
    "facturaId" TEXT NOT NULL,
    "orden" INTEGER NOT NULL,
    "tipo" "TipoLinea" NOT NULL DEFAULT 'OTRO',
    "piscinaId" TEXT,
    "periodo" TEXT,
    "concepto" TEXT NOT NULL,
    "cantidad" DECIMAL(12,3) NOT NULL DEFAULT 1,
    "precio" DECIMAL(12,2) NOT NULL,
    "ivaPct" DECIMAL(4,2) NOT NULL DEFAULT 21,
    "importe" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "LineaFactura_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistroVerifactu" (
    "empresaId" INTEGER NOT NULL DEFAULT falta_empresa(),
    "id" TEXT NOT NULL,
    "secuencia" INTEGER NOT NULL,
    "tipo" "TipoRegistroVerifactu" NOT NULL,
    "facturaId" TEXT NOT NULL,
    "idEmisor" TEXT NOT NULL,
    "numSerie" TEXT NOT NULL,
    "fechaExpedicion" TEXT NOT NULL,
    "tipoFactura" TEXT,
    "cuotaTotal" TEXT,
    "importeTotal" TEXT,
    "huellaAnterior" TEXT,
    "fechaHoraHuso" TEXT NOT NULL,
    "huella" TEXT NOT NULL,
    "xml" TEXT NOT NULL,
    "estadoEnvio" "EstadoEnvioVerifactu" NOT NULL DEFAULT 'PENDIENTE',
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "enviadoAt" TIMESTAMP(3),
    "csv" TEXT,
    "codigoError" TEXT,
    "descripcionError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RegistroVerifactu_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Factura_empresaId_estado_fechaExpedicion_idx" ON "Factura"("empresaId", "estado", "fechaExpedicion");

-- CreateIndex
CREATE INDEX "Factura_clienteId_idx" ON "Factura"("clienteId");

-- CreateIndex
CREATE UNIQUE INDEX "Factura_empresaId_numSerie_key" ON "Factura"("empresaId", "numSerie");

-- CreateIndex
CREATE INDEX "LineaFactura_facturaId_idx" ON "LineaFactura"("facturaId");

-- CreateIndex
CREATE INDEX "LineaFactura_piscinaId_periodo_idx" ON "LineaFactura"("piscinaId", "periodo");

-- CreateIndex
CREATE UNIQUE INDEX "RegistroVerifactu_huella_key" ON "RegistroVerifactu"("huella");

-- CreateIndex
CREATE INDEX "RegistroVerifactu_estadoEnvio_secuencia_idx" ON "RegistroVerifactu"("estadoEnvio", "secuencia");

-- CreateIndex
CREATE UNIQUE INDEX "RegistroVerifactu_empresaId_secuencia_key" ON "RegistroVerifactu"("empresaId", "secuencia");

-- CreateIndex
CREATE INDEX "ProductoVisita_lineaFacturaId_idx" ON "ProductoVisita"("lineaFacturaId");

-- AddForeignKey
ALTER TABLE "ProductoVisita" ADD CONSTRAINT "ProductoVisita_lineaFacturaId_fkey" FOREIGN KEY ("lineaFacturaId") REFERENCES "LineaFactura"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SerieFactura" ADD CONSTRAINT "SerieFactura_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Factura" ADD CONSTRAINT "Factura_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Factura" ADD CONSTRAINT "Factura_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Factura" ADD CONSTRAINT "Factura_rectificadaId_fkey" FOREIGN KEY ("rectificadaId") REFERENCES "Factura"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Factura" ADD CONSTRAINT "Factura_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LineaFactura" ADD CONSTRAINT "LineaFactura_facturaId_fkey" FOREIGN KEY ("facturaId") REFERENCES "Factura"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LineaFactura" ADD CONSTRAINT "LineaFactura_piscinaId_fkey" FOREIGN KEY ("piscinaId") REFERENCES "Piscina"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistroVerifactu" ADD CONSTRAINT "RegistroVerifactu_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistroVerifactu" ADD CONSTRAINT "RegistroVerifactu_facturaId_fkey" FOREIGN KEY ("facturaId") REFERENCES "Factura"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Una factura emitida no se puede borrar ni cambiar (solo anular con registro, poner PDF y anotar el cobro).
CREATE OR REPLACE FUNCTION factura_emitida_inalterable() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD."estado" <> 'BORRADOR' THEN
      RAISE EXCEPTION 'Una factura emitida no se puede borrar';
    END IF;
    RETURN OLD;
  END IF;
  IF OLD."estado" <> 'BORRADOR' AND (
       NEW."numSerie" IS DISTINCT FROM OLD."numSerie" OR NEW."tipo" IS DISTINCT FROM OLD."tipo"
    OR NEW."serie" IS DISTINCT FROM OLD."serie" OR NEW."numero" IS DISTINCT FROM OLD."numero"
    OR NEW."clienteId" IS DISTINCT FROM OLD."clienteId" OR NEW."clienteNombre" IS DISTINCT FROM OLD."clienteNombre"
    OR NEW."clienteNif" IS DISTINCT FROM OLD."clienteNif" OR NEW."clienteDireccion" IS DISTINCT FROM OLD."clienteDireccion"
    OR NEW."fechaExpedicion" IS DISTINCT FROM OLD."fechaExpedicion" OR NEW."fechaOperacion" IS DISTINCT FROM OLD."fechaOperacion"
    OR NEW."base" IS DISTINCT FROM OLD."base" OR NEW."cuota" IS DISTINCT FROM OLD."cuota" OR NEW."total" IS DISTINCT FROM OLD."total"
    OR NEW."descripcion" IS DISTINCT FROM OLD."descripcion" OR NEW."rectificadaId" IS DISTINCT FROM OLD."rectificadaId"
    OR NEW."observaciones" IS DISTINCT FROM OLD."observaciones" OR NEW."formaPago" IS DISTINCT FROM OLD."formaPago"
    OR NEW."vencimiento" IS DISTINCT FROM OLD."vencimiento" OR NEW."periodo" IS DISTINCT FROM OLD."periodo"
    OR NEW."empresaId" IS DISTINCT FROM OLD."empresaId"
    OR (OLD."rutaPdf" IS NOT NULL AND NEW."rutaPdf" IS DISTINCT FROM OLD."rutaPdf")
    OR (OLD."estado" = 'ANULADA' AND NEW."estado" <> 'ANULADA')
    OR (NEW."estado" = 'BORRADOR')
  ) THEN
    RAISE EXCEPTION 'Una factura emitida no se puede modificar: haz una rectificativa';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER factura_emitida_inalterable
  BEFORE UPDATE OR DELETE ON "Factura"
  FOR EACH ROW EXECUTE FUNCTION factura_emitida_inalterable();

CREATE OR REPLACE FUNCTION linea_factura_inalterable() RETURNS trigger AS $$
DECLARE est "EstadoFactura";
BEGIN
  SELECT "estado" INTO est FROM "Factura" WHERE "id" = COALESCE(OLD."facturaId", NEW."facturaId");
  IF est IS NOT NULL AND est <> 'BORRADOR' THEN
    RAISE EXCEPTION 'Las líneas de una factura emitida no se pueden modificar';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER linea_factura_inalterable
  BEFORE INSERT OR UPDATE OR DELETE ON "LineaFactura"
  FOR EACH ROW EXECUTE FUNCTION linea_factura_inalterable();

-- Los registros Verifactu no se borran ni se cambian (solo su estado de envío a la AEAT).
CREATE OR REPLACE FUNCTION registro_verifactu_inalterable() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Un registro de facturación no se puede borrar';
  END IF;
  IF NEW."secuencia" IS DISTINCT FROM OLD."secuencia" OR NEW."tipo" IS DISTINCT FROM OLD."tipo"
    OR NEW."facturaId" IS DISTINCT FROM OLD."facturaId" OR NEW."idEmisor" IS DISTINCT FROM OLD."idEmisor"
    OR NEW."numSerie" IS DISTINCT FROM OLD."numSerie" OR NEW."fechaExpedicion" IS DISTINCT FROM OLD."fechaExpedicion"
    OR NEW."tipoFactura" IS DISTINCT FROM OLD."tipoFactura" OR NEW."cuotaTotal" IS DISTINCT FROM OLD."cuotaTotal"
    OR NEW."importeTotal" IS DISTINCT FROM OLD."importeTotal" OR NEW."huellaAnterior" IS DISTINCT FROM OLD."huellaAnterior"
    OR NEW."fechaHoraHuso" IS DISTINCT FROM OLD."fechaHoraHuso" OR NEW."huella" IS DISTINCT FROM OLD."huella"
    OR NEW."xml" IS DISTINCT FROM OLD."xml" OR NEW."empresaId" IS DISTINCT FROM OLD."empresaId" THEN
    RAISE EXCEPTION 'Un registro de facturación no se puede modificar';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER registro_verifactu_inalterable
  BEFORE UPDATE OR DELETE ON "RegistroVerifactu"
  FOR EACH ROW EXECUTE FUNCTION registro_verifactu_inalterable();

-- Las tablas nuevas tampoco se exponen por la API pública de Supabase.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    ALTER TABLE "SerieFactura" ENABLE ROW LEVEL SECURITY;
    ALTER TABLE "Factura" ENABLE ROW LEVEL SECURITY;
    ALTER TABLE "LineaFactura" ENABLE ROW LEVEL SECURITY;
    ALTER TABLE "RegistroVerifactu" ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON "SerieFactura", "Factura", "LineaFactura", "RegistroVerifactu" FROM anon, authenticated;
  END IF;
END $$;

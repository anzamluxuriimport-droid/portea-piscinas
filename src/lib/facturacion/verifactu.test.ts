import { describe, expect, it } from "vitest";
import {
  fechaAeat,
  fechaHoraHuso,
  huellaAlta,
  huellaAnulacion,
  leerRespuesta,
  sobreSoap,
  urlQr,
  xmlAlta,
} from "./verifactu";
import { calcularTotales, decimalAeat, importeLinea, nombrePeriodo } from "./importes";

// Ejemplos de las especificaciones de la AEAT para la huella de los registros
describe("huella Verifactu", () => {
  it("primer registro de alta", () => {
    expect(
      huellaAlta({
        idEmisor: "89890001K",
        numSerie: "12345678/G33",
        fechaExpedicion: "01-01-2024",
        tipoFactura: "F1",
        cuotaTotal: "12.35",
        importeTotal: "123.45",
        huellaAnterior: "",
        fechaHoraHuso: "2024-01-01T19:20:30+01:00",
      }),
    ).toBe("3C464DAF61ACB827C65FDA19F352A4E3BDC2C640E9E9FC4CC058073F38F12F60");
  });

  it("registro de alta encadenado", () => {
    expect(
      huellaAlta({
        idEmisor: "89890001K",
        numSerie: "12345679/G34",
        fechaExpedicion: "01-01-2024",
        tipoFactura: "F1",
        cuotaTotal: "12.35",
        importeTotal: "123.45",
        huellaAnterior: "3C464DAF61ACB827C65FDA19F352A4E3BDC2C640E9E9FC4CC058073F38F12F60",
        fechaHoraHuso: "2024-01-01T19:20:35+01:00",
      }),
    ).toBe("F7B94CFD8924EDFF273501B01EE5153E4CE8F259766F88CF6ACB8935802A2B97");
  });

  it("registro de anulación", () => {
    expect(
      huellaAnulacion({
        idEmisor: "89890001K",
        numSerie: "12345679/G34",
        fechaExpedicion: "01-01-2024",
        huellaAnterior: "F7B94CFD8924EDFF273501B01EE5153E4CE8F259766F88CF6ACB8935802A2B97",
        fechaHoraHuso: "2024-01-01T19:20:40+01:00",
      }),
    ).toBe("177547C0D57AC74748561D054A9CEC14B4C4EA23D1BEFD6F2E69E3A388F90C68");
  });
});

describe("fechas", () => {
  it("usa la hora de Madrid en invierno y verano", () => {
    expect(fechaHoraHuso(new Date("2027-01-05T09:20:30.700Z"))).toBe("2027-01-05T10:20:30+01:00");
    expect(fechaHoraHuso(new Date("2027-07-05T09:20:30Z"))).toBe("2027-07-05T11:20:30+02:00");
    expect(fechaAeat(new Date("2026-12-31T23:30:00Z"))).toBe("01-01-2027");
  });
});

describe("QR", () => {
  it("codifica el número de serie", () => {
    expect(urlQr({ nif: "89890001K", numSerie: "12345678&G33", fecha: "01-01-2024", importe: "241.40", entorno: "produccion" })).toBe(
      "https://www2.agenciatributaria.gob.es/wlpl/TIKE-CONT/ValidarQR?nif=89890001K&numserie=12345678%26G33&fecha=01-01-2024&importe=241.40",
    );
  });
});

describe("importes e IVA", () => {
  it("redondea al céntimo y calcula la cuota por tipo de IVA", () => {
    expect(importeLinea(2.5, 333)).toBe(833);
    const t = calcularTotales([{ importe: 9000, ivaPct: 21 }, { importe: 650, ivaPct: 21 }, { importe: 1000, ivaPct: 10 }]);
    expect(t.tramos).toEqual([{ tipo: 21, base: 9650, cuota: 2027 }, { tipo: 10, base: 1000, cuota: 100 }]);
    expect(t.total).toBe(9650 + 1000 + 2027 + 100);
    expect(decimalAeat(-1234)).toBe("-12.34");
    expect(nombrePeriodo("2026-12")).toBe("diciembre de 2026");
  });
});

describe("XML", () => {
  const sistema = { nombreRazon: "T SL", nif: "B00000000", nombre: "Portea Piscinas", id: "PP", version: "1.0", numeroInstalacion: "1" };
  it("registro de alta con dos tipos de IVA", () => {
    const xml = xmlAlta({
      emisor: { nombre: "Piscines <Ejemplo> & Cía SL", nif: "B00000000" },
      numSerie: "F2027-00001",
      fechaExpedicion: "05-01-2027",
      tipoFactura: "F1",
      descripcion: "Mantenimiento de piscina",
      destinatario: { nombre: "Comunitat Les Dunes", nif: "h17000002" },
      tramos: [{ tipo: "21.00", base: "100.00", cuota: "21.00" }, { tipo: "10.00", base: "10.00", cuota: "1.00" }],
      cuota: "22.00",
      total: "132.00",
      anterior: null,
      fechaHoraHuso: "2027-01-05T10:20:30+01:00",
      huella: "ABC",
      sistema,
    });
    expect(xml).toContain("Piscines &lt;Ejemplo&gt; &amp; Cía SL");
    expect(xml).toContain("<sum1:NIF>H17000002</sum1:NIF>");
    expect(xml.match(/<sum1:DetalleDesglose>/g)).toHaveLength(2);
    expect(xml).toContain("<sum1:PrimerRegistro>S</sum1:PrimerRegistro>");
    expect(sobreSoap({ nombre: "T", nif: "B00000000" }, [xml])).toContain("<sum:RegistroFactura><sum1:RegistroAlta>");
  });

  it("factura simplificada sin destinatario", () => {
    const xml = xmlAlta({
      emisor: { nombre: "P SL", nif: "B00000000" }, numSerie: "S2027-00001", fechaExpedicion: "05-01-2027", tipoFactura: "F2",
      descripcion: "Mantenimiento", destinatario: null, tramos: [{ tipo: "21.00", base: "50.00", cuota: "10.50" }],
      cuota: "10.50", total: "60.50", anterior: null, fechaHoraHuso: "2027-01-05T10:20:30+01:00", huella: "ABC", sistema,
    });
    expect(xml).not.toContain("Destinatarios");
    expect(xml).toContain("<sum1:TipoFactura>F2</sum1:TipoFactura>");
  });

  it("lee la respuesta de la AEAT", () => {
    const r = leerRespuesta(`<env:Envelope><env:Body><tikR:RespuestaRegFactuSistemaFacturacion>
      <tikR:CSV>A-ABC123</tikR:CSV><tikR:TiempoEsperaEnvio>60</tikR:TiempoEsperaEnvio><tikR:EstadoEnvio>ParcialmenteCorrecto</tikR:EstadoEnvio>
      <tikR:RespuestaLinea><tikR:IDFactura><tik:IDEmisorFactura>B00000000</tik:IDEmisorFactura><tik:NumSerieFactura>F2027-00001</tik:NumSerieFactura></tikR:IDFactura>
      <tikR:Operacion><tik:TipoOperacion>Alta</tik:TipoOperacion></tikR:Operacion><tikR:EstadoRegistro>Correcto</tikR:EstadoRegistro></tikR:RespuestaLinea>
      <tikR:RespuestaLinea><tikR:IDFactura><tik:NumSerieFactura>F2027-00002</tik:NumSerieFactura></tikR:IDFactura>
      <tikR:EstadoRegistro>Incorrecto</tikR:EstadoRegistro><tikR:CodigoErrorRegistro>1100</tikR:CodigoErrorRegistro><tikR:DescripcionErrorRegistro>Valor no permitido</tikR:DescripcionErrorRegistro></tikR:RespuestaLinea>
      </tikR:RespuestaRegFactuSistemaFacturacion></env:Body></env:Envelope>`);
    expect(r.csv).toBe("A-ABC123");
    expect(r.tiempoEsperaSeg).toBe(60);
    expect(r.lineas).toEqual([
      { numSerie: "F2027-00001", anulacion: false, estado: "Correcto", codigoError: undefined, descripcionError: undefined },
      { numSerie: "F2027-00002", anulacion: false, estado: "Incorrecto", codigoError: "1100", descripcionError: "Valor no permitido" },
    ]);
  });
});

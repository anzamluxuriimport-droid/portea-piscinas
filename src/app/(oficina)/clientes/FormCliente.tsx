import { Direccion } from "@/components/Direccion";
import { CANALES_AVISO, TIPOS_CLIENTE } from "@/lib/piscinas";
import type { Cliente } from "@/generated/prisma/client";

/** Campos del cliente (alta y edición). */
export function CamposCliente({ c }: { c?: Cliente | null }) {
  return (
    <>
      <fieldset>
        <legend>Datos del cliente</legend>
        <div className="rejilla">
          <label>Tipo
            <select name="tipo" defaultValue={c?.tipo ?? "PARTICULAR"}>
              {Object.entries(TIPOS_CLIENTE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Nombre<input name="nombre" defaultValue={c?.nombre} placeholder="Joan Puig · Comunidad Les Dunes · Hotel Mar Blau" required /></label>
          <label>NIF <span className="ayuda">(para facturar)</span><input name="nif" defaultValue={c?.nif ?? ""} /></label>
          <label>Persona de contacto<input name="contacto" defaultValue={c?.contacto ?? ""} placeholder="Administrador de la finca, recepción…" /></label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Contacto y avisos</legend>
        <div className="rejilla">
          <label>Teléfono móvil<input name="telefono" type="tel" defaultValue={c?.telefono ?? ""} /></label>
          <label>Email<input name="email" type="email" defaultValue={c?.email ?? ""} /></label>
          <label>Avisar de cada visita por
            <select name="avisoPor" defaultValue={c?.avisoPor ?? "WHATSAPP"}>
              {Object.entries(CANALES_AVISO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Dirección de facturación <span className="ayuda">(opcional: si está vacía, se usa la de la piscina)</span></legend>
        <div className="rejilla">
          <label className="ancho">Dirección<input name="direccion" defaultValue={c?.direccion ?? ""} /></label>
          <Direccion
            nombres={{ cp: "codigoPostal", municipio: "municipio", provincia: "provincia" }}
            valores={{ cp: c?.codigoPostal, municipio: c?.municipio, provincia: c?.provincia }}
            obligatoria={false}
          />
          <label>Forma de pago<input name="formaPago" defaultValue={c?.formaPago ?? ""} placeholder="Domiciliación bancaria, transferencia…" /></label>
          <label>IBAN <span className="ayuda">(opcional)</span><input name="iban" defaultValue={c?.iban ?? ""} autoComplete="off" placeholder="ES00 0000 0000 0000 0000 0000" /></label>
        </div>
      </fieldset>
      <label>Notas<textarea name="notas" defaultValue={c?.notas ?? ""} /></label>
    </>
  );
}

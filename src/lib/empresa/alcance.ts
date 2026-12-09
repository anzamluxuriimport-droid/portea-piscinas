/**
 * Separación de datos por empresa (multiempresa).
 *
 * Cada consulta a la base de datos pasa por `aplicarEmpresa`, que añade la empresa de quien la hace:
 * - en las tablas con columna empresaId, a los filtros (where) y a las altas (data);
 * - en las tablas "hijas" (fotos y productos de la visita), a través de su tabla madre.
 * Si una consulta pide datos de otra empresa o enlaza un registro de otra empresa, se rechaza.
 * Las tablas comunes de la plataforma (ninguna por ahora) no se tocan.
 */

export class ErrorEmpresa extends Error {}

/** Tablas con columna empresaId. */
export const MODELOS_EMPRESA = new Set(["Usuario", "Tecnico", "Cliente", "Piscina", "ParadaRuta", "Producto", "Visita", "SerieFactura", "Factura", "RegistroVerifactu", "MovimientoStock", "Incidencia"]);

/** Tablas hijas: su empresa es la de la tabla madre (relación y campo que la enlaza). */
export const MODELOS_HIJOS: Record<string, { relacion: string; campo: string; madre: string }> = {
  FotoVisita: { relacion: "visita", campo: "visitaId", madre: "Visita" },
  ProductoVisita: { relacion: "visita", campo: "visitaId", madre: "Visita" },
  LineaFactura: { relacion: "factura", campo: "facturaId", madre: "Factura" },
  FotoPiscina: { relacion: "piscina", campo: "piscinaId", madre: "Piscina" },
};

/** Tablas comunes de la plataforma, sin empresa. */
export const MODELOS_COMUNES = new Set<string>([]);

/** Campos que enlazan con otra tabla de empresa: al guardar se comprueba que el registro enlazado es de la misma empresa. */
export const ENLACES: Record<string, string> = {
  clienteId: "Cliente",
  piscinaId: "Piscina",
  tecnicoId: "Tecnico",
  usuarioId: "Usuario",
  creadoPorId: "Usuario",
  productoId: "Producto",
  visitaId: "Visita",
  facturaId: "Factura",
  rectificadaId: "Factura",
};

const CON_WHERE = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "delete",
  "deleteMany",
  "upsert",
]);
const CON_DATA = new Set(["create", "createMany", "createManyAndReturn", "update", "updateMany", "updateManyAndReturn", "upsert"]);

type Obj = Record<string, unknown>;
const esObjeto = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof Date) && Object.getPrototypeOf(v) === Object.prototype;

/** Enlaces (campo → ids) que aparecen en los datos que se guardan, también en altas anidadas. */
export function enlacesEn(data: unknown, encontrados: Record<string, Set<string>> = {}) {
  if (Array.isArray(data)) {
    for (const d of data) enlacesEn(d, encontrados);
  } else if (esObjeto(data)) {
    for (const [k, v] of Object.entries(data)) {
      const modelo = ENLACES[k];
      const id = typeof v === "string" ? v : esObjeto(v) && typeof v.set === "string" ? v.set : null;
      if (modelo && id) (encontrados[modelo] ??= new Set()).add(id);
      else if (typeof v === "object" && v !== null) enlacesEn(v, encontrados);
    }
  }
  return encontrados;
}

function comprobarEmpresaEn(o: Obj, empresaId: number) {
  if ("empresaId" in o && o.empresaId !== undefined && o.empresaId !== empresaId) {
    throw new ErrorEmpresa("No se pueden usar datos de otra empresa");
  }
}

function filtroPropio(where: unknown, empresaId: number): Obj {
  const w: Obj = esObjeto(where) ? { ...where } : {};
  comprobarEmpresaEn(w, empresaId);
  // claves únicas compuestas: empresaId_codigo, empresaId_numero…
  for (const [k, v] of Object.entries(w)) {
    if (k.startsWith("empresaId_") && esObjeto(v)) comprobarEmpresaEn(v, empresaId);
  }
  w.empresaId = empresaId;
  return w;
}

function filtroHijo(where: unknown, relacion: string, empresaId: number): Obj {
  const w: Obj = esObjeto(where) ? { ...where } : {};
  const y = w.AND === undefined ? [] : Array.isArray(w.AND) ? w.AND : [w.AND];
  w.AND = [...y, { [relacion]: { empresaId } }];
  return w;
}

function datosPropios(data: unknown, empresaId: number): unknown {
  if (Array.isArray(data)) return data.map((d) => datosPropios(d, empresaId));
  const d: Obj = esObjeto(data) ? { ...data } : {};
  comprobarEmpresaEn(d, empresaId);
  d.empresaId = empresaId;
  return d;
}

function sinCambioDeEmpresa(data: unknown, empresaId: number) {
  if (esObjeto(data)) comprobarEmpresaEn(data, empresaId);
}

export type Consulta = { model?: string; operation: string; args: Obj };

/**
 * Devuelve los argumentos de la consulta limitados a la empresa y los enlaces que hay que comprobar.
 * Lanza ErrorEmpresa si la consulta intenta salir de su empresa.
 */
export function aplicarEmpresa({ model, operation, args }: Consulta, empresaId: number): { args: Obj; enlaces: Record<string, Set<string>> } {
  if (!model || MODELOS_COMUNES.has(model)) return { args, enlaces: {} };
  const a: Obj = { ...(args ?? {}) };

  if (model === "Empresa") {
    if (operation.startsWith("create")) throw new ErrorEmpresa("Las empresas nuevas se dan de alta desde el registro");
    if (CON_WHERE.has(operation)) {
      const w: Obj = esObjeto(a.where) ? { ...a.where } : {};
      if (w.id !== undefined && w.id !== empresaId) throw new ErrorEmpresa("No se pueden usar datos de otra empresa");
      w.id = empresaId;
      a.where = w;
    }
    if (operation === "upsert") a.create = { ...(a.create as Obj), id: empresaId };
    if (esObjeto(a.data) && a.data.id !== undefined && a.data.id !== empresaId) throw new ErrorEmpresa("No se puede cambiar el número de empresa");
    return { args: a, enlaces: {} };
  }

  const hijo = MODELOS_HIJOS[model];
  if (!hijo && !MODELOS_EMPRESA.has(model)) throw new ErrorEmpresa(`Tabla sin empresa definida: ${model}`);

  if (CON_WHERE.has(operation)) a.where = hijo ? filtroHijo(a.where, hijo.relacion, empresaId) : filtroPropio(a.where, empresaId);

  let enlaces: Record<string, Set<string>> = {};
  if (CON_DATA.has(operation)) {
    if (operation === "upsert") {
      a.create = hijo ? a.create : datosPropios(a.create, empresaId);
      sinCambioDeEmpresa(a.update, empresaId);
      enlaces = enlacesEn([a.create, a.update]);
    } else if (operation.startsWith("create")) {
      if (!hijo) a.data = datosPropios(a.data, empresaId);
      enlaces = enlacesEn(a.data);
    } else {
      sinCambioDeEmpresa(a.data, empresaId);
      enlaces = enlacesEn(a.data);
    }
  }
  return { args: a, enlaces };
}

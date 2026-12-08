import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { urlBaseDatos } from "./config";
import { aplicarEmpresa, ErrorEmpresa, MODELOS_COMUNES } from "./empresa/alcance";
import { empresaActual } from "./empresa/contexto";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function crear() {
  // pocas conexiones por instancia: en Vercel cada función es una instancia
  const adapter = new PrismaPg({ connectionString: urlBaseDatos(), max: 3 });
  return new PrismaClient({ adapter });
}

/**
 * Acceso SIN separación por empresa. Solo para lo que no pertenece a una sesión:
 * entrar (buscar el usuario por su email), el primer arranque y el alta de empresas nuevas. Para todo lo demás, usa `db`.
 */
export const dbGlobal = globalForPrisma.prisma ?? crear();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = dbGlobal;

const nombreDelegado = (modelo: string) => modelo[0].toLowerCase() + modelo.slice(1);

/**
 * Comprueba que los registros enlazados (cliente, piscina, técnico…) son de la misma empresa.
 * Ojo: consulta fuera de la transacción en curso, así que un registro creado dentro de la misma transacción
 * aún no se ve: créalo antes, fuera de ella.
 */
async function comprobarEnlaces(enlaces: Record<string, Set<string>>, empresaId: number) {
  for (const [modelo, ids] of Object.entries(enlaces)) {
    const lista = [...ids];
    const delegado = (dbGlobal as unknown as Record<string, { count(a: unknown): Promise<number> }>)[nombreDelegado(modelo)];
    const n = await delegado.count({ where: { id: { in: lista }, empresaId } });
    if (n !== lista.length) throw new ErrorEmpresa("No se pueden enlazar datos de otra empresa");
  }
}

/**
 * Acceso normal a la base de datos: cada consulta queda limitada a la empresa de la sesión
 * (o a la indicada con conEmpresa). Ver src/lib/empresa/alcance.ts.
 */
export const db = dbGlobal.$extends({
  name: "empresa",
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        if (MODELOS_COMUNES.has(model)) return query(args);
        const empresaId = await empresaActual();
        const r = aplicarEmpresa({ model, operation, args: args as Record<string, unknown> }, empresaId);
        await comprobarEnlaces(r.enlaces, empresaId);
        return query(r.args as typeof args);
      },
    },
  },
});

export type Db = typeof db;

/** Cliente de una transacción interactiva de `db` (con la separación por empresa). */
export type Tx = Parameters<Parameters<Db["$transaction"]>[0]>[0];

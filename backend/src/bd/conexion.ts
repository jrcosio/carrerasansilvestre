import { fileURLToPath } from 'node:url';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

export type BaseDatos = NodePgDatabase;
export type Transaccion = Parameters<Parameters<BaseDatos['transaction']>[0]>[0];

export function conectar(url: string, alFallar: (e: Error) => void = () => {}) {
  const grupo = new pg.Pool({ connectionString: url, max: 10, connectionTimeoutMillis: 5000 });
  // Sin esto, perder una conexión inactiva detendría el proceso.
  grupo.on('error', alFallar);
  return { bd: drizzle(grupo) as BaseDatos, cerrar: () => grupo.end() };
}

export async function migrar(bd: BaseDatos) {
  await migrate(bd, { migrationsFolder: fileURLToPath(new URL('./migraciones', import.meta.url)) });
}

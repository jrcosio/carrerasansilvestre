import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';
import { conectar, migrar } from '../../src/bd/conexion.ts';

declare module 'vitest' {
  interface ProvidedContext {
    urlPostgres: string;
  }
}

/** Un solo PostgreSQL real para toda la suite, con una base de datos ya migrada que cada fichero clona. */
export default async function preparar(proyecto: TestProject) {
  const contenedor = await new PostgreSqlContainer('postgres:18-alpine')
    .withDatabase('plantilla')
    .withTmpFs({ '/var/lib/postgresql': 'rw' })
    .start();
  const url = contenedor.getConnectionUri();
  const { bd, cerrar } = conectar(url);
  await migrar(bd);
  await cerrar();
  proyecto.provide('urlPostgres', url);
  return async () => {
    await contenedor.stop();
  };
}

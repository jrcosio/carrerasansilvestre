import { execFileSync } from 'node:child_process';
import { PostgreSqlContainer } from '@testcontainers/postgresql';

/** Compila la web y arranca un PostgreSQL real que comparten todos los procesos. */
export default async function preparar() {
  // La prueba de despliegue usa sus propios contenedores.
  if (process.env.DESPLIEGUE) return;
  const compilar = async () =>
    execFileSync('npx', ['vite', 'build', 'frontend', '--logLevel', 'error'], {
      cwd: new URL('..', import.meta.url),
      stdio: 'inherit',
    });
  const [contenedor] = await Promise.all([
    new PostgreSqlContainer('postgres:18-alpine').withTmpFs({ '/var/lib/postgresql': 'rw' }).start(),
    compilar(),
  ]);
  process.env.URL_POSTGRES_E2E = contenedor.getConnectionUri();
  return async () => {
    await contenedor.stop();
  };
}

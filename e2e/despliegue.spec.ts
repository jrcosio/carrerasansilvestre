import { execFile } from 'node:child_process';
import { rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { test as base, expect } from '@playwright/test';
import { CONTRASENA, entrar, guardado, inscribirConTeclado, ir, registrarLlegada } from './entorno.ts';

/** Prueba la imagen y los guiones que se usan en el servidor, en un proyecto de Compose aparte. */
const PUERTO = 3210;
const URL_WEB = `http://localhost:${PUERTO}`;
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const ENTORNO = {
  ...process.env,
  COMPOSE_PROJECT_NAME: 'sansilvestre-prueba',
  COMPOSE_PROFILES: '',
  PUERTO: String(PUERTO),
  POSTGRES_PASSWORD: 'solo-para-esta-prueba',
  ADMIN_USUARIO: '',
  ADMIN_CONTRASENA_INICIAL: CONTRASENA,
};

async function ejecutar(orden: string, argumentos: string[], respuesta?: string) {
  const proceso = promisify(execFile)(orden, argumentos, { cwd: RAIZ, env: ENTORNO });
  proceso.child.stdin?.end(respuesta);
  return (await proceso).stdout.trim();
}
const compose = (...a: string[]) => ejecutar('docker', ['compose', ...a]);

const test = base.extend({ baseURL: URL_WEB });
test.describe.configure({ mode: 'serial', timeout: 120_000 });

const copias: string[] = [];
const copiar = async () => {
  const fichero = await ejecutar('./scripts/copia.sh', []);
  copias.push(fichero);
  return fichero;
};
const llegadas = async () => {
  const anio = new Date().getFullYear();
  const r = await fetch(`${URL_WEB}/api/publico/ediciones/${anio}/clasificacion`);
  return ((await r.json()) as { llegadas: { nombre: string }[] }).llegadas.map((l) => l.nombre);
};

test.beforeAll(async () => {
  await compose('up', '-d', '--build', '--wait');
});

test.afterAll(async () => {
  await compose('down', '--volumes');
  await Promise.all(copias.map((c) => rm(join(RAIZ, c), { force: true })));
});

test('arranca en limpio, corre una carrera, y una copia la recupera', async ({ page }) => {
  await entrar(page);
  await page.getByRole('button', { name: 'Crear edición' }).click();
  await expect(page.getByLabel('Dorsal')).toBeFocused();
  await inscribirConTeclado(page, 1, 'Ana Rábago', 'f');
  await inscribirConTeclado(page, 2, 'Íñigo Cosío', 'm');
  await ir(page, 'Crono');
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await registrarLlegada(page, 1);
  await expect(page.getByTestId('tiempo')).toHaveCount(1);
  await guardado(page);
  expect(await llegadas()).toEqual(['Ana Rábago']);

  const copia = await copiar();
  await registrarLlegada(page, 2);
  await expect(page.getByTestId('tiempo')).toHaveCount(2);
  await guardado(page);
  expect(await llegadas()).toEqual(['Ana Rábago', 'Íñigo Cosío']);

  const salida = await ejecutar('./scripts/restaurar.sh', [copia], 'restaurar\n');
  copias.push(salida.split(' ').at(-1) as string);
  await compose('up', '-d', '--wait');
  expect(await llegadas()).toEqual(['Ana Rábago']);
  await expect(page.getByTestId('tiempo')).toHaveCount(1);

  // La copia previa a la restauración permite deshacerla.
  const otra = await ejecutar('./scripts/restaurar.sh', [copias.at(-1) as string], 'restaurar\n');
  copias.push(otra.split(' ').at(-1) as string);
  await compose('up', '-d', '--wait');
  expect(await llegadas()).toEqual(['Ana Rábago', 'Íñigo Cosío']);
});

test('no restaura un fichero que no es una copia ni sin confirmar', async () => {
  const falso = join(tmpdir(), `no-es-una-copia-${process.pid}.dump`);
  await writeFile(falso, 'esto no es una copia');
  await expect(ejecutar('./scripts/restaurar.sh', [falso], 'restaurar\n')).rejects.toThrow(
    'No se ha cambiado',
  );
  await rm(falso);
  const buena = await copiar();
  await expect(ejecutar('./scripts/restaurar.sh', [buena], 'no\n')).rejects.toThrow();
  expect(await llegadas()).toHaveLength(2);
});

test('conserva los datos al recrear los contenedores', async () => {
  await compose('up', '-d', '--force-recreate', '--wait');
  expect(await llegadas()).toHaveLength(2);
});

test('la base de datos no está expuesta y la aplicación no tiene privilegios', async () => {
  const servicios = (await compose('ps', '--format', 'json'))
    .split('\n')
    .map((l) => JSON.parse(l) as { Service: string; Publishers: { PublishedPort: number; URL: string }[] });
  const publicados = servicios.flatMap((s) =>
    (s.Publishers ?? [])
      .filter((p) => p.PublishedPort)
      .map((p) => `${s.Service} ${p.URL}:${p.PublishedPort}`),
  );
  expect(publicados).toEqual([`app 127.0.0.1:${PUERTO}`]);
  expect(await compose('exec', '-T', 'app', 'id', '-un')).toBe('node');
  await expect(compose('exec', '-T', 'app', 'touch', '/app/x')).rejects.toThrow('Read-only');
  const registros = await compose('logs', '--no-color');
  expect(registros).not.toContain(CONTRASENA);
  expect(registros).not.toContain(ENTORNO.POSTGRES_PASSWORD);
});

test('restablece la contraseña desde el servidor', async ({ page }) => {
  await ejecutar(
    'docker',
    ['compose', 'exec', '-T', 'app', 'node', 'backend/src/cli/restablecer-contrasena.ts'],
    'otra-nieve-distinta\n',
  );
  await entrar(page);
  await expect(page.getByRole('alert')).toBeVisible();
  await entrar(page, 'otra-nieve-distinta');
  await expect(page.getByRole('navigation')).toBeVisible();
});

test('la web pública se ve en menos de 2 segundos con una conexión móvil', async ({ page }) => {
  const red = await page.context().newCDPSession(page);
  await red.send('Network.enable');
  // «Fast 4G» de las herramientas de Chrome: 9 Mb/s y 165 ms de espera.
  await red.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 165,
    downloadThroughput: (9_000_000 / 8) * 0.9,
    uploadThroughput: (1_500_000 / 8) * 0.9,
  });
  const inicio = performance.now();
  await page.goto('/', { waitUntil: 'commit' });
  await page.getByTestId('puesto').first().waitFor();
  const tardado = performance.now() - inicio;
  console.log(`Primera visita con 4G: ${Math.round(tardado)} ms`);
  expect(tardado).toBeLessThan(2000);
});

test('500 personas siguen la carrera a la vez', async () => {
  console.log(await ejecutar('node', ['e2e/carga.ts', URL_WEB, '500']));
});

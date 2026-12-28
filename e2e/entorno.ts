import { spawn } from 'node:child_process';
import { randomInt, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { test as base, expect, type Page } from '@playwright/test';
import pg from 'pg';
import type { EstadoServidor } from '../shared/src/cambios.ts';

export { expect };
export const CONTRASENA = 'nieve-en-la-braña';
export const ANIO = new Date().getFullYear();
const RAIZ = fileURLToPath(new URL('..', import.meta.url));

type Servidor = { url: string; limpiar: () => Promise<void>; consultar: pg.Pool['query'] };

export const test = base.extend<{ limpio: undefined }, { servidor: Servidor }>({
  servidor: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright exige desestructurar las dependencias
    async ({}, usar, info) => {
      const urlBase = process.env.URL_POSTGRES_E2E as string;
      const nombre = `e2e_${info.workerIndex}`;
      const admin = new pg.Client({ connectionString: urlBase });
      await admin.connect();
      await admin.query(`create database ${nombre}`);
      await admin.end();

      const urlBd = new URL(urlBase);
      urlBd.pathname = `/${nombre}`;
      const puerto = 4100 + info.workerIndex;
      const proceso = spawn('node', ['backend/src/servidor.ts'], {
        cwd: RAIZ,
        env: {
          PATH: process.env.PATH,
          DATABASE_URL: urlBd.href,
          ENTORNO: 'prueba',
          PUERTO: String(puerto),
          PROXIES_DE_CONFIANZA: 'loopback',
          DIR_WEB: `${RAIZ}frontend/dist`,
          ADMIN_CONTRASENA_INICIAL: CONTRASENA,
        },
        stdio: ['ignore', 'inherit', 'inherit'],
      });
      const url = `http://localhost:${puerto}`;
      await expect
        .poll(
          () =>
            fetch(`${url}/api/salud`).then(
              (r) => r.status,
              () => 0,
            ),
          { timeout: 20_000 },
        )
        .toBe(200);

      const grupo = new pg.Pool({ connectionString: urlBd.href, max: 2 });
      const { rows } = await grupo.query('select contrasena_hash from administrador');
      await usar({
        url,
        consultar: grupo.query.bind(grupo) as pg.Pool['query'],
        limpiar: async () => {
          await grupo.query('truncate edicion, participante, llegada, cambio, sesion');
          await grupo.query('update administrador set contrasena_hash = $1', [rows[0].contrasena_hash]);
        },
      });
      await grupo.end();
      proceso.kill('SIGTERM');
    },
    { scope: 'worker' },
  ],
  baseURL: async ({ servidor }, usar) => usar(servidor.url),
  // Cada prueba viene de una dirección distinta: el bloqueo por intentos de una no afecta a las demás.
  extraHTTPHeaders: async ({ servidor: _ }, usar) =>
    usar({ 'x-forwarded-for': `203.0.${randomInt(256)}.${randomInt(256)}` }),
  limpio: [
    async ({ servidor }, usar) => {
      await servidor.limpiar();
      await usar(undefined);
    },
    { auto: true },
  ],
});

export async function entrar(page: Page, contrasena = CONTRASENA) {
  await page.goto('/gestion');
  await page.getByLabel('Usuario').fill('admin');
  await page.getByLabel('Contraseña').fill(contrasena);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

/** Entra y deja abierta la gestión de una edición recién creada, con los atletas indicados. */
export async function abrirCarrera(page: Page, atletas: [number, string, 'M' | 'F'][] = [], anio = ANIO) {
  await entrar(page);
  await expect(page.getByRole('button', { name: 'Crear edición' })).toBeVisible();
  const id = await crearEdicion(page, anio);
  if (atletas.length) {
    await enviar(
      page,
      id,
      atletas.map(([dorsal, nombre, categoria]) => ({
        tipo: 'participante.crear',
        datos: { participanteId: randomUUID(), dorsal, nombre, categoria },
      })),
    );
  }
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Registro de participantes' })).toBeVisible();
  return id;
}

const cabeceras = (page: Page) => ({ origin: new URL(page.url()).origin });

export async function crearEdicion(page: Page, anio: number): Promise<string> {
  const r = await page.request.post('/api/gestion/ediciones', {
    headers: cabeceras(page),
    data: { anio, fecha: `${anio}-12-31` },
  });
  expect(r.status()).toBe(201);
  return (await r.json()).id;
}

/** Envía cambios como si fuera otro dispositivo. */
export async function enviar(page: Page, id: string, acciones: { tipo: string; datos: object }[]) {
  const dispositivoId = randomUUID();
  const r = await page.request.post(`/api/gestion/ediciones/${id}/cambios`, {
    headers: cabeceras(page),
    data: {
      cambios: acciones.map((a) => ({
        id: randomUUID(),
        dispositivoId,
        hechoEn: new Date().toISOString(),
        ...a,
      })),
    },
  });
  expect(r.status(), await r.text()).toBe(200);
  return (await r.json()) as EstadoServidor;
}

export async function estadoServidor(page: Page, id: string): Promise<EstadoServidor> {
  return (await page.request.get(`/api/gestion/ediciones/${id}`)).json();
}

export const ir = (page: Page, pantalla: string) =>
  page.getByRole('navigation').getByRole('link', { name: pantalla }).click();

export async function inscribirConTeclado(page: Page, dorsal: number, nombre: string, tecla: 'm' | 'f') {
  await page.keyboard.type(String(dorsal));
  await page.keyboard.press('Tab');
  await page.keyboard.type(nombre);
  await page.keyboard.press('Tab');
  await page.keyboard.press(tecla);
  await page.keyboard.press('Enter');
}

export async function registrarLlegada(page: Page, dorsal: number) {
  await page.getByLabel('Dorsal').fill(String(dorsal));
  await page.keyboard.press('Enter');
}

export const conexion = (page: Page) => page.getByRole('status', { name: 'Conexión' });
export const guardado = (page: Page) => expect(conexion(page)).toContainText('Todo guardado');

export const aMs = (texto: string | null) => {
  const [h = 0, m = 0, s = 0] = (texto ?? '').split(':').map(Number);
  return Math.round((h * 3600 + m * 60 + s) * 1000);
};
export const crono = async (page: Page) => aMs(await page.getByRole('timer').getAttribute('data-tiempo'));

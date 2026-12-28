import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import {
  abrirCarrera,
  aMs,
  conexion,
  crono,
  enviar,
  estadoServidor,
  expect,
  guardado,
  inscribirConTeclado,
  ir,
  registrarLlegada,
  test,
} from './entorno.ts';

const instalada = (page: Page) => page.evaluate(async () => void (await navigator.serviceWorker.ready));

test('un corte de 30 minutos no pierde nada', async ({ page, context }) => {
  test.setTimeout(90_000);
  await page.clock.install();
  const id = await abrirCarrera(
    page,
    Array.from({ length: 40 }, (_, i) => [i, `Atleta ${i}`, i % 2 ? 'F' : 'M']),
  );
  await instalada(page);
  await ir(page, 'Crono');
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await expect(page.getByText('En marcha')).toBeVisible();
  await guardado(page);

  await context.setOffline(true);
  await expect(conexion(page)).toContainText('Sin conexión');
  await ir(page, 'Registro');
  await expect(page.getByLabel('Dorsal')).toBeFocused();
  for (let i = 100; i < 120; i++) await inscribirConTeclado(page, i, `Tarde ${i}`, 'm');
  await expect(page.getByTestId('total')).toHaveText('60');

  await ir(page, 'Crono');
  const dorsales = [
    ...Array.from({ length: 40 }, (_, i) => i),
    ...Array.from({ length: 10 }, (_, i) => 100 + i),
  ];
  for (const [i, dorsal] of dorsales.entries()) {
    if (i % 10 === 0) await page.clock.fastForward('06:00');
    await registrarLlegada(page, dorsal);
  }
  const filas = page.getByRole('table').getByRole('row');
  await expect(filas).toHaveCount(51);
  await expect(conexion(page)).toContainText('70 cambios por enviar');

  const antes = await crono(page);
  expect(antes).toBeGreaterThan(30 * 60_000);
  await page.reload();
  await expect(filas).toHaveCount(51);
  await expect(page.getByText('En marcha')).toBeVisible();
  expect(await crono(page)).toBeGreaterThanOrEqual(antes);
  await expect(conexion(page)).toContainText('70 cambios por enviar');
  const enPantalla = await page.getByTestId('tiempo').allTextContents();
  const [descarga] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Descargar general' }).click(),
  ]);
  expect((await readFile(await descarga.path(), 'utf8')).trim().split('\n')).toHaveLength(51);

  await context.setOffline(false);
  await guardado(page);
  const final = await estadoServidor(page, id);
  expect(final.participantes).toHaveLength(60);
  expect(final.llegadas).toHaveLength(50);
  expect(final.conflictos).toEqual([]);
  expect(final.llegadas.map((l) => Math.floor(l.tiempoMs / 100) * 100)).toEqual(enPantalla.map(aMs));
});

test('dos personas con el mismo dorsal: se conservan las dos y se resuelve', async ({ page, context }) => {
  const id = await abrirCarrera(page);
  await instalada(page);
  await context.setOffline(true);
  await inscribirConTeclado(page, 5, 'Eva Ruiz', 'f');
  await expect(page.getByTestId('total')).toHaveText('1');
  // `page.request` no pasa por el corte de red de la página: actúa como el otro dispositivo.
  await enviar(page, id, [
    {
      tipo: 'participante.crear',
      datos: { participanteId: randomUUID(), dorsal: 5, nombre: 'Luis', categoria: 'M' },
    },
  ]);
  await context.setOffline(false);
  await page.getByRole('link', { name: 'Resolver 1 conflicto' }).click();
  await expect(page.getByText('Eva Ruiz').first()).toBeVisible();
  await expect(page.getByText('Luis').first()).toBeVisible();
  await page.getByLabel('Otro dorsal').fill('6');
  await page.getByRole('button', { name: 'Usar este dorsal' }).click();
  await expect(page.getByText('No hay conflictos')).toBeVisible();
  const final = await estadoServidor(page, id);
  expect(final.participantes.map((p) => [p.dorsal, p.nombre])).toEqual([
    [5, 'Luis'],
    [6, 'Eva Ruiz'],
  ]);
});

test('guarda el tiempo de un dorsal que este dispositivo no conoce', async ({ page, context }) => {
  const id = await abrirCarrera(page, [[1, 'Ana', 'F']]);
  await ir(page, 'Crono');
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await guardado(page);
  await context.setOffline(true);
  await enviar(page, id, [
    {
      tipo: 'participante.crear',
      datos: { participanteId: randomUUID(), dorsal: 50, nombre: 'Pío', categoria: 'M' },
    },
  ]);
  await registrarLlegada(page, 50);
  await expect(page.getByText('El dorsal 050 no está en este dispositivo')).toBeVisible();
  // El aviso no estorba: se puede registrar a otro corredor antes de decidir.
  await registrarLlegada(page, 1);
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(2);
  await page.getByRole('button', { name: 'Guardar su tiempo' }).click();
  await expect(page.getByText('Sin identificar')).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(3);
  await expect(page.getByRole('table')).toContainText('Pío');
  await expect(page.getByText('Sin identificar')).toHaveCount(0);
  const { llegadas } = await estadoServidor(page, id);
  expect(llegadas).toHaveLength(2);
  // El 50 cruzó antes que el 1, aunque se confirmara después.
  await expect(page.getByRole('table').getByRole('row').nth(1)).toContainText('Pío');
});

test('con la sesión caducada se sigue trabajando y se envía al volver a entrar', async ({
  page,
  servidor,
}) => {
  const id = await abrirCarrera(page);
  await servidor.consultar('delete from sesion');
  await expect(conexion(page)).toContainText('Sesión caducada');
  await inscribirConTeclado(page, 8, 'Ana', 'f');
  await expect(page.getByTestId('total')).toHaveText('1');
  await page.reload();
  await expect(page.getByTestId('total')).toHaveText('1');
  await page.getByRole('button', { name: 'Volver a entrar' }).click();
  const dialogo = page.getByRole('dialog');
  await dialogo.getByLabel('Usuario').fill('admin');
  await dialogo.getByLabel('Contraseña').fill('nieve-en-la-braña');
  await dialogo.getByRole('button', { name: 'Entrar' }).click();
  await guardado(page);
  expect((await estadoServidor(page, id)).participantes).toHaveLength(1);
});

test('avisa antes de salir con cambios sin enviar', async ({ page, context }) => {
  await abrirCarrera(page);
  await context.setOffline(true);
  await inscribirConTeclado(page, 8, 'Ana', 'f');
  await expect(conexion(page)).toContainText('1 cambio por enviar');
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(page.getByRole('dialog')).toContainText('1 cambio sin enviar');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByTestId('total')).toHaveText('1');
});

test('con la red colgada abre al momento con lo que hay en el dispositivo', async ({ page, context }) => {
  await abrirCarrera(page, [[1, 'Ana', 'F']]);
  await instalada(page);
  await ir(page, 'Crono');
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await expect(page.getByText('En marcha')).toBeVisible();
  await guardado(page);

  // La peor cobertura: las peticiones salen, pero nadie responde.
  await context.route('**/api/**', () => {});
  await page.reload();
  await expect(page.getByText('En marcha')).toBeVisible({ timeout: 3000 });
  await registrarLlegada(page, 1);
  await expect(page.getByTestId('tiempo')).toHaveCount(1, { timeout: 1000 });
});

test('un fallo del servidor no cierra la sesión ni borra lo guardado', async ({ page, context }) => {
  await abrirCarrera(page, [[1, 'Ana', 'F']]);
  await context.route('**/api/**', (ruta) =>
    ruta.fulfill({ status: 500, json: { error: { codigo: 'interno', mensaje: 'Ha fallado algo' } } }),
  );
  await page.reload();
  await expect(page.getByTestId('total')).toHaveText('1');
  await expect(conexion(page)).toContainText('No se puede guardar en el servidor');
  await context.unroute('**/api/**');
  await guardado(page);
});

test('si el dispositivo no puede guardar una llegada, avisa con el dorsal y el tiempo', async ({ page }) => {
  await abrirCarrera(page, [[7, 'Ana', 'F']]);
  await ir(page, 'Crono');
  await expect(page.getByLabel('Dorsal')).toBeFocused();
  await page.evaluate(() => {
    IDBObjectStore.prototype.add = () => {
      throw new DOMException('Sin espacio', 'QuotaExceededError');
    };
    IDBObjectStore.prototype.put = IDBObjectStore.prototype.add;
  });
  await registrarLlegada(page, 7);
  await expect(page.getByText('No se ha guardado. Apúntalo: dorsal 007, 00:00:00.0')).toBeVisible();
});

test('la sesión caducada sin nada pendiente vuelve al acceso y no deja datos', async ({ page, servidor }) => {
  await abrirCarrera(page, [[1, 'Ana', 'F']]);
  await servidor.consultar('delete from sesion');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
  const guardados = await page.evaluate(async () => {
    const [bd] = await indexedDB.databases();
    return new Promise<number>((resolver) => {
      const abrir = indexedDB.open(bd?.name as string);
      abrir.onsuccess = () => {
        const cuenta = abrir.result.transaction('estados').objectStore('estados').count();
        cuenta.onsuccess = () => resolver(cuenta.result);
      };
    });
  });
  expect(guardados).toBe(0);
});

import { randomUUID } from 'node:crypto';
import {
  ANIO,
  abrirCarrera,
  crearEdicion,
  enviar,
  expect,
  guardado,
  inscribirConTeclado,
  ir,
  test,
} from './entorno.ts';

test('cierra la carrera, la publica como definitiva y la reabre', async ({ page }) => {
  await abrirCarrera(page, [[1, 'Ana', 'F']]);
  await ir(page, 'Ediciones');
  await page.getByRole('button', { name: `Cerrar la carrera de ${ANIO}` }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar carrera' }).click();
  await expect(page.getByText(`Carrera de ${ANIO} cerrada`)).toBeVisible();

  await ir(page, 'Registro');
  await expect(page.getByLabel('Dorsal')).toHaveCount(0);
  await expect(page.getByText('Esta edición está cerrada').first()).toBeVisible();
  await ir(page, 'Lista');
  await expect(page.getByRole('table')).toContainText('Ana');
  await expect(page.getByRole('button', { name: 'Editar a Ana' })).toHaveCount(0);
  await ir(page, 'Crono');
  await expect(page.getByRole('button', { name: 'Iniciar' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Descargar general' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByText('Definitiva')).toBeVisible();

  await page.goto('/gestion/ediciones');
  await page.getByRole('button', { name: `Reabrir la carrera de ${ANIO}` }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reabrir carrera' }).click();
  await ir(page, 'Registro');
  await expect(page.getByLabel('Dorsal')).toBeVisible();
});

test('no cierra con conflictos ni con cambios sin enviar', async ({ page, context }) => {
  const id = await abrirCarrera(page);
  await enviar(page, id, [
    {
      tipo: 'llegada.registrar',
      datos: { llegadaId: randomUUID(), participanteId: null, dorsal: 9, cronoId: null, tiempoMs: 1 },
    },
  ]);
  await ir(page, 'Ediciones');
  const cerrar = page.getByRole('button', { name: `Cerrar la carrera de ${ANIO}` });
  await cerrar.click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar carrera' }).click();
  await expect(page.getByText('Hay conflictos sin resolver')).toBeVisible();

  await page.getByRole('link', { name: 'Resolver 1 conflicto' }).click();
  await page.getByRole('button', { name: 'Descartar' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Descartar' }).click();
  await expect(page.getByText('No hay conflictos')).toBeVisible();

  await ir(page, 'Registro');
  await context.setOffline(true);
  await expect(page.getByLabel('Dorsal')).toBeFocused();
  await inscribirConTeclado(page, 1, 'Ana', 'f');
  await ir(page, 'Ediciones');
  await cerrar.click();
  await expect(page.getByText('Falta 1 cambio por enviar')).toBeVisible();
});

test('cada edición muestra solo lo suyo', async ({ page }) => {
  await abrirCarrera(page, [[1, 'De este año', 'F']]);
  const vieja = await crearEdicion(page, ANIO - 1);
  await enviar(page, vieja, [
    {
      tipo: 'participante.crear',
      datos: { participanteId: randomUUID(), dorsal: 1, nombre: 'De antes', categoria: 'M' },
    },
  ]);
  await ir(page, 'Ediciones');
  await page.getByRole('button', { name: `Trabajar con ${ANIO - 1}` }).click();
  await ir(page, 'Lista');
  await expect(page.getByRole('table')).toContainText('De antes');
  await expect(page.getByRole('table')).not.toContainText('De este año');
  await page.reload();
  await expect(page.getByRole('table')).toContainText('De antes');
  await guardado(page);
});

test('crea otra edición y rechaza un año repetido', async ({ page }) => {
  await abrirCarrera(page);
  await ir(page, 'Ediciones');
  await page.getByLabel('Año').fill(String(ANIO));
  await page.getByLabel('Fecha').fill(`${ANIO}-12-31`);
  await page.getByRole('button', { name: 'Crear edición' }).click();
  await expect(page.getByRole('alert')).toHaveText(`La edición de ${ANIO} ya existe`);
  await page.getByLabel('Año').fill(String(ANIO + 1));
  await page.getByLabel('Fecha').fill(`${ANIO + 1}-12-31`);
  await page.getByRole('button', { name: 'Crear edición' }).click();
  await expect(page.getByRole('button', { name: `Cerrar la carrera de ${ANIO + 1}` })).toBeVisible();
});

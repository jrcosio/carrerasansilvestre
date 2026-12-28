import { readFile } from 'node:fs/promises';
import {
  ANIO,
  abrirCarrera,
  aMs,
  crono,
  estadoServidor,
  expect,
  guardado,
  ir,
  registrarLlegada,
  test,
} from './entorno.ts';

const ATLETAS: [number, string, 'M' | 'F'][] = [
  [1, 'Ana Señas', 'F'],
  [2, 'Luis', 'M'],
  [3, 'Eva', 'F'],
  [4, 'Pío', 'M'],
];

test.beforeEach(async ({ page }) => {
  await abrirCarrera(page, ATLETAS);
  await ir(page, 'Crono');
});

test('registra llegadas, ordena y no admite repetidos', async ({ page }) => {
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await expect(page.getByText('En marcha')).toBeVisible();
  await registrarLlegada(page, 3);
  await expect(page.getByText(/^Eva - 00:00:0\d\.\d$/)).toBeVisible();
  await expect(page.getByLabel('Dorsal')).toHaveValue('');
  await expect(page.getByLabel('Dorsal')).toBeFocused();
  await page.getByLabel('Dorsal').fill('1');
  await page.getByRole('button', { name: 'Registrar' }).click();
  await registrarLlegada(page, 2);

  const filas = page.getByRole('table').getByRole('row');
  await expect(filas).toHaveCount(4);
  for (const [i, nombre] of ['Eva', 'Ana Señas', 'Luis'].entries()) {
    await expect(filas.nth(i + 1)).toContainText(nombre);
  }

  await page.getByLabel('Dorsal').fill('003');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Dorsal 003 ya registrado')).toBeVisible();
  await registrarLlegada(page, 99);
  await expect(page.getByText('Dorsal 099 no existe')).toBeVisible();
  await expect(page.getByLabel('Dorsal')).toHaveValue('');
  await expect(filas).toHaveCount(4);
});

test('una doble pulsación cuenta como una llegada', async ({ page }) => {
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await page.getByLabel('Dorsal').fill('1');
  await page.getByRole('button', { name: 'Registrar' }).dblclick();
  await expect(page.getByText(/^Ana Señas - /)).toBeVisible();
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(2);
  await expect(page.getByText('Introduce un dorsal')).toHaveCount(0);
});

test('guarda lo que marca la pantalla y responde al momento', async ({ page }) => {
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await page.waitForTimeout(700);
  await page.getByLabel('Dorsal').fill('1');
  // Se mide dentro de la página para no contar el retraso de la herramienta de pruebas.
  const medida = await page.evaluate(async () => {
    const reloj = document.querySelector('[role=timer]') as HTMLElement;
    const boton = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Registrar'));
    const enPantalla = reloj.dataset.tiempo;
    const inicio = performance.now();
    boton?.click();
    while (!document.querySelector('table')) await new Promise((r) => requestAnimationFrame(r));
    return { enPantalla, espera: performance.now() - inicio };
  });
  expect(medida.espera).toBeLessThan(200);
  const celda = page.getByRole('table').getByRole('row').nth(1).getByTestId('tiempo');
  const guardadoMs = aMs(await celda.textContent());
  expect(Math.abs(guardadoMs - aMs(medida.enPantalla ?? ''))).toBeLessThanOrEqual(100);
});

test('el crono sigue tras recargar y tras cerrar la página', async ({ page, context }) => {
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await page.waitForTimeout(1000);
  const antes = await crono(page);
  await page.reload();
  await expect(page.getByText('En marcha')).toBeVisible();
  expect(await crono(page)).toBeGreaterThanOrEqual(antes);
  await page.close();
  const otra = await context.newPage();
  await otra.goto('/gestion/crono');
  await expect(otra.getByText('En marcha')).toBeVisible();
  expect(await crono(otra)).toBeGreaterThanOrEqual(antes);
});

test('pausa, reanuda y pone a cero conservando las llegadas', async ({ page }) => {
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await expect(page.getByRole('button', { name: 'Iniciar' })).toBeDisabled();
  await page.waitForTimeout(600);
  await registrarLlegada(page, 1);
  await expect(page.getByRole('table')).toBeVisible();
  await page.getByRole('button', { name: 'Pausar' }).click();
  await expect(page.getByRole('main').getByText('En pausa')).toBeVisible();
  const parado = await crono(page);
  await page.waitForTimeout(500);
  expect(await crono(page)).toBe(parado);
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await expect.poll(() => crono(page)).toBeGreaterThan(parado);
  expect(await crono(page)).toBeLessThan(parado + 3000);

  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Poner a cero' }).click();
  await expect(page.getByText('Detenido')).toBeVisible();
  expect(await crono(page)).toBe(0);
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(2);
});

test('borra un tiempo y permite registrarlo otra vez', async ({ page }) => {
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await registrarLlegada(page, 1);
  await page.getByRole('button', { name: 'Borrar el tiempo de Ana Señas' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Borrar' }).click();
  await expect(page.getByText('Todavía no ha llegado nadie')).toBeVisible();
  await registrarLlegada(page, 1);
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(2);
});

test('corregir a un atleta cambia la clasificación y conserva su tiempo', async ({ page }) => {
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await registrarLlegada(page, 1);
  const fila = page.getByRole('table').getByRole('row').nth(1);
  const tiempo = await fila.getByTestId('tiempo').textContent();
  await ir(page, 'Lista');
  await page.getByRole('button', { name: 'Editar a Ana Señas' }).click();
  await page.getByRole('dialog').getByLabel('Nombre completo').fill('Ana Peña');
  await page.getByRole('dialog').getByLabel('Dorsal').fill('77');
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click();
  await ir(page, 'Crono');
  await expect(fila).toContainText('Ana Peña');
  await expect(fila).toContainText('77');
  await expect(fila.getByTestId('tiempo')).toHaveText(tiempo ?? '');
});

test('descarga las tres clasificaciones', async ({ page }) => {
  await page.getByRole('button', { name: 'Descargar general' }).click();
  await expect(page.getByText('No hay datos')).toBeVisible();
  await page.getByRole('button', { name: 'Iniciar' }).click();
  for (const d of [2, 1, 4]) await registrarLlegada(page, d);
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(4);

  const descargar = async (nombre: string) => {
    const [d] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: `Descargar ${nombre}` }).click(),
    ]);
    return { fichero: d.suggestedFilename(), texto: await readFile(await d.path(), 'utf8') };
  };
  const general = await descargar('general');
  expect(general.fichero).toBe(`clasificacion_general_${ANIO}.csv`);
  const lineas = general.texto.split('\n');
  expect(lineas[0]).toBe('\uFEFFPosicion;Dorsal;Nombre;Sexo;Tiempo');
  expect(lineas[1]).toMatch(/^1;2;"Luis";Masculino;00:00:\d\d\.\d$/);
  expect(lineas[2]).toMatch(/^2;1;"Ana Señas";Femenino;/);
  expect((await descargar('femenina')).texto.trim().split('\n')).toHaveLength(2);
  expect((await descargar('masculina')).texto).toMatch(/\n2;4;"Pío";Masculino;/);
});

test('otro dispositivo ve el mismo crono', async ({ page, browser, servidor }) => {
  await page.getByRole('button', { name: 'Iniciar' }).click();
  await guardado(page);
  const contexto = await browser.newContext({
    baseURL: servidor.url,
    storageState: await page.context().storageState(),
  });
  const meta = await contexto.newPage();
  await meta.goto('/gestion/crono');
  await expect(meta.getByText('En marcha')).toBeVisible();
  const [a, b] = await Promise.all([crono(page), crono(meta)]);
  expect(Math.abs(a - b)).toBeLessThanOrEqual(500);
  await registrarLlegada(meta, 2);
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(2);
  const id = (await (await page.request.get('/api/gestion/ediciones')).json())[0].id;
  expect((await estadoServidor(page, id)).llegadas).toHaveLength(1);
  await contexto.close();
});

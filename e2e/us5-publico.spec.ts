import { randomUUID } from 'node:crypto';
import { devices } from '@playwright/test';
import { ANIO, abrirCarrera, crearEdicion, enviar, expect, test } from './entorno.ts';

const atleta = (dorsal: number, nombre: string, categoria: 'M' | 'F') => ({
  participanteId: randomUUID(),
  dorsal,
  nombre,
  categoria,
});
const inscribir = (a: ReturnType<typeof atleta>) => ({ tipo: 'participante.crear', datos: a });
const llega = (a: ReturnType<typeof atleta>, tiempoMs: number) => ({
  tipo: 'llegada.registrar',
  datos: {
    llegadaId: randomUUID(),
    participanteId: a.participanteId,
    dorsal: a.dorsal,
    cronoId: null,
    tiempoMs,
  },
});

test('sigue la carrera en directo y consulta otros años desde el móvil', async ({
  page,
  browser,
  servidor,
}) => {
  const [ana, luis, eva, sin] = [
    atleta(1, 'Ana Señas', 'F'),
    atleta(2, 'Luis Gómez', 'M'),
    atleta(3, 'Eva Peña', 'F'),
    atleta(4, 'Sin Tiempo', 'M'),
  ];
  const id = await abrirCarrera(page);
  await enviar(page, id, [
    ...[ana, luis, eva, sin].map(inscribir),
    llega(luis, 1_700_000),
    llega(ana, 1_800_000),
  ]);
  const vieja = await crearEdicion(page, ANIO - 1);
  const pio = atleta(9, 'Pío del Año Pasado', 'M');
  await enviar(page, vieja, [inscribir(pio), llega(pio, 1_000_000)]);
  await page.request.put(`/api/gestion/ediciones/${vieja}/estado`, {
    headers: { origin: servidor.url },
    data: { estado: 'cerrada' },
  });

  const movil = await browser.newContext({ ...devices['Pixel 7'], locale: 'es-ES', baseURL: servidor.url });
  const visita = await movil.newPage();
  await visita.goto('/');
  await expect(visita.getByRole('heading', { level: 1 })).toContainText('San Silvestre Purriega');
  await expect(visita.getByText('Provisional')).toBeVisible();
  const puestos = visita.getByTestId('puesto');
  await expect(puestos).toHaveCount(2);
  await expect(visita.getByText('Sin Tiempo')).toHaveCount(0);

  await enviar(page, id, [llega(eva, 1_750_000)]);
  await expect(puestos).toHaveCount(3, { timeout: 10_000 });

  await visita.getByRole('button', { name: 'Femenina' }).click();
  await expect(puestos).toHaveCount(2);
  await expect(visita.locator('[data-testid=puesto][data-posicion="1"]')).toContainText('Eva Peña');
  await expect(visita.locator('[data-testid=puesto][data-posicion="1"]')).toContainText('00:29:10.0');
  await expect(visita.locator('[data-testid=puesto][data-posicion="1"]')).toContainText('003');
  await visita.getByRole('button', { name: 'Masculina' }).click();
  await expect(puestos).toHaveCount(1);

  await visita.getByRole('link', { name: String(ANIO - 1) }).click();
  await expect(visita).toHaveURL(new RegExp(`/${ANIO - 1}$`));
  await expect(visita.getByText('Definitiva')).toBeVisible();
  await expect(visita.getByText('Pío del Año Pasado')).toBeVisible();
  // Nada se sale de la pantalla del móvil.
  const sobra = await visita.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sobra).toBeLessThanOrEqual(0);
  await movil.close();
});

test('muestra la mascota, quién organiza y quién colabora', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'Mascota de la San Silvestre Purriega' })).toBeVisible();
  const organizan = page.getByRole('region', { name: 'Organizan' });
  await expect(organizan).toContainText('Ayuntamiento de Polaciones');
  await expect(organizan).toContainText('Ayuntamiento de Tudanca');
  await expect(page.getByRole('region', { name: 'Colabora' })).toContainText('Asociación PeñaSagra');
  // Las imágenes existen de verdad, no solo su hueco.
  await page.getByRole('region', { name: 'Colabora' }).scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page.locator('img').evaluateAll((v) => v.map((i) => (i as HTMLImageElement).naturalWidth > 0)),
    )
    .toEqual([true, true, true, true]);
});

test('explica cuándo no hay llegadas, ni edición, ni ediciones', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Todavía no hay ninguna carrera')).toBeVisible();
  await abrirCarrera(page);
  await page.goto('/');
  await expect(page.getByText('Todavía no ha llegado nadie')).toBeVisible();
  await page.goto('/2015');
  await expect(page.getByText('No hay datos de 2015')).toBeVisible();
  await page.getByRole('link', { name: String(ANIO) }).click();
  await expect(page.getByText('Todavía no ha llegado nadie')).toBeVisible();
});

test('sigue mostrando los datos si se corta la red del visitante', async ({ page, context }) => {
  const id = await abrirCarrera(page);
  const ana = atleta(1, 'Ana', 'F');
  await enviar(page, id, [inscribir(ana), llega(ana, 1000)]);
  await page.goto('/');
  await expect(page.getByTestId('puesto')).toContainText('Ana');
  await context.setOffline(true);
  await expect(page.getByText('Sin conexión')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId('puesto')).toContainText('Ana');
});

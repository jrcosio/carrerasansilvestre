import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { abrirCarrera, conexion, expect, guardado, ir, registrarLlegada, test } from './entorno.ts';

async function revisar(page: Page, donde: string) {
  await page.waitForTimeout(300);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map((v) => `${donde}: ${v.id} → ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual(
    [],
  );
}

/** Los controles de la gestión se usan con las manos frías: 44 × 44 px como mínimo. */
async function tactiles(page: Page, donde: string) {
  const pequenos = await page
    .locator(
      'button:visible, a:visible, input:visible:not([type=radio]), label:has(input[type=radio]):visible',
    )
    .evaluateAll((nodos) =>
      nodos
        .map((n) => ({
          texto: n.textContent || n.getAttribute('aria-label') || n.id,
          r: n.getBoundingClientRect(),
        }))
        .filter(({ r }) => r.width < 44 || r.height < 44)
        .map(({ texto, r }) => `${texto} (${Math.round(r.width)}×${Math.round(r.height)})`),
    );
  expect(pequenos, donde).toEqual([]);
}

for (const [tamano, ancho] of [
  ['móvil', 390],
  ['ordenador', 1280],
] as const) {
  test(`todas las pantallas son accesibles en ${tamano}`, async ({ page, context }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: ancho, height: 850 });
    await page.goto('/gestion');
    await revisar(page, 'acceso');
    await tactiles(page, 'acceso');

    await abrirCarrera(page, [
      [1, 'Ana Señas', 'F'],
      [2, 'Luis Gómez de la Torre y Fernández-Cavada', 'M'],
      [3, 'Eva', 'F'],
      [4, 'Pío', 'M'],
    ]);
    for (const pantalla of ['Registro', 'Lista', 'Crono', 'Ediciones', 'Contraseña']) {
      await ir(page, pantalla);
      if (pantalla === 'Crono') {
        await page.getByRole('button', { name: 'Iniciar' }).click();
        for (const d of [1, 2, 3, 4]) await registrarLlegada(page, d);
        await expect(page.getByRole('table').getByRole('row')).toHaveCount(5);
      }
      await revisar(page, pantalla);
      await tactiles(page, pantalla);
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(sobra, `${pantalla} no cabe a lo ancho`).toBeLessThanOrEqual(0);
    }

    await ir(page, 'Crono');
    await context.setOffline(true);
    await registrarLlegada(page, 70);
    await page.getByRole('button', { name: 'Guardar su tiempo' }).click();
    await expect(conexion(page)).toContainText('1 cambio por enviar');
    await revisar(page, 'sin conexión');
    await context.setOffline(false);
    await guardado(page);
    await page.getByRole('link', { name: 'Resolver 1 conflicto' }).click();
    await revisar(page, 'conflictos');
    await tactiles(page, 'conflictos');

    await page.goto('/');
    await expect(page.getByTestId('puesto')).toHaveCount(4);
    await revisar(page, 'pública');
    await page.goto('/2015');
    await revisar(page, 'sin datos');
  });
}

test('respeta la preferencia de movimiento reducido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const animadas = await page.evaluate(() => document.getAnimations().length);
  expect(animadas).toBe(0);
});

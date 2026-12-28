import { CONTRASENA, entrar, expect, test } from './entorno.ts';

test('sin sesión solo se ve la pantalla de acceso', async ({ page }) => {
  const respuestas: string[] = [];
  page.on('response', (r) => {
    if (r.url().includes('/api/gestion') && r.ok()) respuestas.push(r.url());
  });
  for (const ruta of ['', '/registro', '/lista', '/crono', '/ediciones', '/contrasena', '/conflictos']) {
    await page.goto(`/gestion${ruta}`);
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
    await expect(page.getByRole('navigation')).toHaveCount(0);
  }
  expect(respuestas).toEqual([]);
});

test('entra con los datos correctos y sale', async ({ page }) => {
  await entrar(page);
  await expect(page.getByRole('button', { name: 'Crear edición' })).toBeVisible();
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
  await page.goto('/gestion/lista');
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
});

test('con datos erróneos no dice cuál ha fallado y acaba bloqueando', async ({ page }) => {
  await entrar(page, 'no-es-esta');
  const error = page.getByRole('alert');
  await expect(error).toHaveText('El usuario o la contraseña no son correctos');
  for (let i = 0; i < 4; i++) {
    const respuesta = page.waitForResponse('**/api/sesion');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await respuesta;
  }
  await page.getByLabel('Contraseña').fill(CONTRASENA);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(error).toHaveText('Demasiados intentos. Espera 15 minutos.');
});

import { abrirCarrera, CONTRASENA, conexion, entrar, expect, ir, test } from './entorno.ts';

const NUEVA = 'albarcas-y-panderetas';

test('cambia la contraseña y cierra las demás sesiones', async ({ page, browser, servidor }) => {
  await abrirCarrera(page);
  const contexto = await browser.newContext({ baseURL: servidor.url });
  const otra = await contexto.newPage();
  await entrar(otra);
  await expect(otra.getByRole('heading', { name: 'Registro de participantes' })).toBeVisible();

  await ir(page, 'Contraseña');
  await page.getByLabel('Contraseña actual').fill(CONTRASENA);
  await page.getByLabel('Contraseña nueva').fill(NUEVA);
  await page.getByLabel('Repite la nueva').fill(NUEVA);
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByText('Contraseña cambiada')).toBeVisible();

  await expect(conexion(otra)).toContainText('Sesión caducada');
  await contexto.close();
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
  await entrar(page, CONTRASENA);
  await expect(page.getByRole('alert')).toBeVisible();
  await entrar(page, NUEVA);
  await expect(page.getByRole('heading', { name: 'Registro de participantes' })).toBeVisible();
});

test('explica por qué no la cambia', async ({ page }) => {
  await abrirCarrera(page);
  await ir(page, 'Contraseña');
  const probar = async (actual: string, nueva: string, repetida: string, mensaje: string) => {
    await page.getByLabel('Contraseña actual').fill(actual);
    await page.getByLabel('Contraseña nueva').fill(nueva);
    await page.getByLabel('Repite la nueva').fill(repetida);
    await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
    await expect(page.getByRole('alert')).toHaveText(mensaje);
  };
  await probar(CONTRASENA, 'corta', 'corta', 'La contraseña nueva debe tener al menos 10 caracteres');
  await probar(CONTRASENA, NUEVA, `${NUEVA}x`, 'Las dos contraseñas nuevas no coinciden');
  await probar('no-es-esta', NUEVA, NUEVA, 'La contraseña actual no es correcta');
});

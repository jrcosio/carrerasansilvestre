import {
  ANIO,
  abrirCarrera,
  entrar,
  estadoServidor,
  expect,
  guardado,
  inscribirConTeclado,
  ir,
  test,
} from './entorno.ts';

test('ofrece crear la edición del año en curso', async ({ page }) => {
  await entrar(page);
  await expect(page.getByLabel('Año')).toHaveValue(String(ANIO));
  await expect(page.getByLabel('Fecha')).toHaveValue(`${ANIO}-12-31`);
  await page.getByRole('button', { name: 'Crear edición' }).click();
  await expect(page.getByRole('heading', { name: 'Registro de participantes' })).toBeVisible();
  await expect(page.getByLabel('Dorsal')).toBeFocused();
});

test('ofrece la edición de este año si las que hay son de otros y están cerradas', async ({ page }) => {
  const id = await abrirCarrera(page, [], ANIO - 1);
  await page.request.put(`/api/gestion/ediciones/${id}/estado`, {
    headers: { origin: new URL(page.url()).origin },
    data: { estado: 'cerrada' },
  });
  await page.reload();
  await page.getByRole('link', { name: `Crear la edición de ${ANIO}` }).click();
  await expect(page.getByLabel('Año')).toHaveValue(String(ANIO));
  await page.getByRole('button', { name: 'Crear edición' }).click();
  await page.getByRole('button', { name: `Trabajar con ${ANIO}` }).click();
  await ir(page, 'Registro');
  await expect(page.getByLabel('Dorsal')).toBeFocused();
});

test('inscribe a 20 atletas seguidos sin tocar el ratón', async ({ page }) => {
  const id = await abrirCarrera(page);
  await expect(page.getByLabel('Dorsal')).toBeFocused();
  for (let i = 0; i < 20; i++) await inscribirConTeclado(page, i, `Atleta ${i}`, i % 2 ? 'f' : 'm');
  await expect(page.getByTestId('total')).toHaveText('20');
  await expect(page.getByTestId('total-m')).toHaveText('10');
  await expect(page.getByTestId('total-f')).toHaveText('10');
  await guardado(page);
  expect((await estadoServidor(page, id)).participantes).toHaveLength(20);
});

test('avisa de lo que falta y del dorsal repetido', async ({ page }) => {
  await abrirCarrera(page, [[12, 'Ana Gómez', 'F']]);
  await page.getByRole('button', { name: 'Añadir' }).click();
  await expect(page.getByText('Introduce un dorsal')).toBeVisible();
  await expect(page.getByLabel('Dorsal')).toBeFocused();
  await inscribirConTeclado(page, 12, 'Otra persona', 'f');
  await expect(page.getByText('El dorsal 012 ya existe')).toBeVisible();
  await expect(page.getByTestId('total')).toHaveText('1');
});

test('lista, corrige y borra', async ({ page }) => {
  const id = await abrirCarrera(page, [
    [10, 'Diez', 'M'],
    [9, 'Nueve', 'F'],
    [0, 'Íñigo "El Purriego"; Peña', 'M'],
  ]);
  await ir(page, 'Lista');
  const filas = page.getByRole('table').getByRole('row');
  await expect(filas).toHaveCount(4);
  await expect(filas.nth(1)).toContainText('Íñigo "El Purriego"; Peña');
  await expect(filas.nth(1)).toContainText('000');
  await expect(filas.nth(2)).toContainText('Nueve');
  await expect(filas.nth(3)).toContainText('Diez');

  await page.getByRole('button', { name: 'Editar a Diez' }).click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo.getByLabel('Dorsal')).toHaveValue('010');
  await dialogo.getByLabel('Dorsal').fill('009');
  await dialogo.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('El dorsal 009 ya existe')).toBeVisible();
  await dialogo.getByLabel('Dorsal').fill('1');
  await dialogo.getByLabel('Nombre completo').fill('Uno');
  await dialogo.getByText('Femenino').click();
  await dialogo.getByRole('button', { name: 'Guardar' }).click();
  await expect(filas.nth(2)).toContainText('Uno');

  await page.getByRole('button', { name: 'Borrar a Nueve' }).click();
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(filas).toHaveCount(4);
  await page.getByRole('button', { name: 'Borrar a Nueve' }).click();
  await dialogo.getByRole('button', { name: 'Borrar' }).click();
  await expect(filas).toHaveCount(3);

  await guardado(page);
  const { participantes } = await estadoServidor(page, id);
  expect(participantes.map((p) => [p.dorsal, p.nombre, p.categoria])).toEqual([
    [0, 'Íñigo "El Purriego"; Peña', 'M'],
    [1, 'Uno', 'F'],
  ]);
});

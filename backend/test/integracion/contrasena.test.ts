import { expect, it } from 'vitest';
import { restablecerContrasena } from '../../src/servicios/acceso.ts';
import { CONTRASENA, servidorDePrueba } from './ayuda.ts';

const s = servidorDePrueba();
const cambiar = (actual: string, nueva: string, cookie = s.cookie) =>
  s.pedir('PUT', '/api/gestion/contrasena', { actual, nueva }, { cookie });
const sigue = async (cookie: string) =>
  (await s.pedir('GET', '/api/sesion', undefined, { cookie })).statusCode;

it('rechaza la actual errónea y la nueva demasiado corta', async () => {
  expect((await cambiar('no-es-esta', 'otra-contraseña')).statusCode).toBe(403);
  const corta = await cambiar(CONTRASENA, 'corta');
  expect(corta.statusCode).toBe(400);
  expect(corta.json().error.campo).toBe('nueva');
  expect((await s.entrar()).codigo).toBe(204);
});

it('cambia la contraseña y cierra las demás sesiones', async () => {
  const otra = (await s.entrar()).cookie;
  expect((await cambiar(CONTRASENA, 'nueva-contraseña')).statusCode).toBe(204);
  expect(await sigue(s.cookie)).toBe(200);
  expect(await sigue(otra)).toBe(401);
  expect((await s.entrar(CONTRASENA)).codigo).toBe(401);
  expect((await s.entrar('nueva-contraseña')).codigo).toBe(204);
});

it('se puede restablecer desde el servidor y cierra todas las sesiones', async () => {
  await expect(restablecerContrasena(s.bd, 'corta')).rejects.toThrow();
  await restablecerContrasena(s.bd, 'recuperada-desde-servidor');
  expect(await sigue(s.cookie)).toBe(401);
  expect((await s.entrar('recuperada-desde-servidor')).codigo).toBe(204);
});

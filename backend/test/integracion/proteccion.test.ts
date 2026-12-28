import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { servidorDePrueba } from './ayuda.ts';

const s = servidorDePrueba();
const id = randomUUID();
const RUTAS = [
  ['GET', '/api/gestion/hora'],
  ['GET', '/api/gestion/ediciones'],
  ['POST', '/api/gestion/ediciones'],
  ['PUT', `/api/gestion/ediciones/${id}/estado`],
  ['GET', `/api/gestion/ediciones/${id}`],
  ['POST', `/api/gestion/ediciones/${id}/cambios`],
  ['POST', `/api/gestion/conflictos/${id}/resolucion`],
  ['PUT', '/api/gestion/contrasena'],
] as const;

it('esta lista contiene todas las rutas de gestión', () => {
  // Si se añade una ruta y no se apunta aquí, esta prueba falla.
  const registradas = s.app.rutas.filter((r) => r.url.startsWith('/api/gestion') && r.metodo !== 'HEAD');
  expect(registradas).toHaveLength(RUTAS.length);
});

it.each(RUTAS)('%s %s exige sesión', async (metodo, url) => {
  const cuerpo = metodo === 'GET' ? undefined : {};
  for (const cookie of ['', 'ssp_sesion=inventada']) {
    const r = await s.pedir(metodo, url, cuerpo, { cookie });
    expect(r.statusCode).toBe(401);
    expect(r.json().error.codigo).toBe('sin_sesion');
  }
});

it.each(RUTAS.filter(([m]) => m !== 'GET'))('%s %s rechaza otros orígenes', async (metodo, url) => {
  const ajeno = await s.pedir(metodo, url, {}, { origin: 'https://otro.example' });
  expect(ajeno.statusCode).toBe(403);
  const sinOrigen = await s.pedir(metodo, url, {}, { origin: '' });
  expect(sinOrigen.statusCode).toBe(403);
});

it('protege también la entrada frente a otros orígenes', async () => {
  const r = await s.pedir('POST', '/api/sesion', {}, { origin: 'https://otro.example' });
  expect(r.statusCode).toBe(403);
});

it('responde al control de salud y con error claro a lo que no existe', async () => {
  expect((await s.pedir('GET', '/api/salud')).statusCode).toBe(200);
  const r = await s.pedir('GET', '/api/no-existe');
  expect(r.statusCode).toBe(404);
  expect(r.json().error.codigo).toBe('no_encontrado');
});

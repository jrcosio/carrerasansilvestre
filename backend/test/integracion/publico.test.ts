import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { atleta, cambio, servidorDePrueba } from './ayuda.ts';

const s = servidorDePrueba();
const sinSesion = { cookie: '' };
const ver = (url: string, extra = {}) => s.pedir('GET', url, undefined, { ...sinSesion, ...extra });

it('publica solo los datos permitidos, en orden y solo de quien ha llegado', async () => {
  const id = await s.crearEdicion(2026);
  const [a, b, c] = [atleta(1, 'Ana', 'F'), atleta(2, 'Luis'), atleta(3, 'Sin tiempo')];
  const llega = (p: typeof a, tiempoMs: number) =>
    cambio('llegada.registrar', {
      llegadaId: randomUUID(),
      participanteId: p.participanteId,
      dorsal: p.dorsal,
      cronoId: null,
      tiempoMs,
    });
  await s.enviar(id, ...[a, b, c].map((p) => cambio('participante.crear', p)), llega(a, 200), llega(b, 100));

  const r = await ver('/api/publico/ediciones/2026/clasificacion');
  expect(r.statusCode).toBe(200);
  expect(r.json()).toEqual({
    anio: 2026,
    fecha: '2026-12-31',
    estado: 'abierta',
    llegadas: [
      { dorsal: 2, nombre: 'Luis', categoria: 'M', tiempoMs: 100 },
      { dorsal: 1, nombre: 'Ana', categoria: 'F', tiempoMs: 200 },
    ],
  });

  const etiqueta = String(r.headers.etag);
  const url = '/api/publico/ediciones/2026/clasificacion';
  expect((await ver(url, { 'if-none-match': etiqueta })).statusCode).toBe(304);
  await s.pedir('PUT', `/api/gestion/ediciones/${id}/estado`, { estado: 'cerrada' });
  const cerrada = await ver(url, { 'if-none-match': etiqueta });
  expect(cerrada.statusCode).toBe(200);
  expect(cerrada.json().estado).toBe('cerrada');
});

it('lista los años sin datos internos', async () => {
  await s.crearEdicion(2025);
  expect((await ver('/api/publico/ediciones')).json()).toEqual([
    { anio: 2026, fecha: '2026-12-31', estado: 'cerrada' },
    { anio: 2025, fecha: '2025-12-31', estado: 'abierta' },
  ]);
});

it('responde 404 a un año sin edición y a un año imposible', async () => {
  expect((await ver('/api/publico/ediciones/2019/clasificacion')).statusCode).toBe(404);
  expect((await ver('/api/publico/ediciones/abc/clasificacion')).statusCode).toBe(404);
});

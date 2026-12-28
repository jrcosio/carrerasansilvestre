import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { atleta, cambio, servidorDePrueba } from './ayuda.ts';

const s = servidorDePrueba();
const poner = (id: string, estado: string) =>
  s.pedir('PUT', `/api/gestion/ediciones/${id}/estado`, { estado });

it('cierra, impide cambios y reabre', async () => {
  const id = await s.crearEdicion(2026);
  await s.enviar(id, cambio('participante.crear', atleta(1)));
  const cierre = await poner(id, 'cerrada');
  expect(cierre.statusCode).toBe(200);
  expect(cierre.json().estado).toBe('cerrada');

  // Lo que llega tarde desde otro dispositivo no se aplica, pero tampoco se pierde.
  const tarde = cambio('participante.crear', atleta(2));
  const r = await s.enviar(id, tarde);
  expect(r.resultados[0]).toEqual({ id: tarde.id, estado: 'conflicto', motivo: 'edicion_cerrada' });
  expect(r.participantes).toHaveLength(1);
  const url = `/api/gestion/conflictos/${tarde.id}/resolucion`;
  expect((await s.pedir('POST', url, { opcion: 'reintentar' })).statusCode).toBe(409);

  expect((await poner(id, 'abierta')).statusCode).toBe(200);
  const reintento = await s.pedir('POST', url, { opcion: 'reintentar' });
  expect(reintento.json().participantes).toHaveLength(2);
});

it('no cierra con conflictos pendientes', async () => {
  const id = await s.crearEdicion(2025);
  const suelta = cambio('llegada.registrar', {
    llegadaId: randomUUID(),
    participanteId: null,
    dorsal: 9,
    cronoId: null,
    tiempoMs: 1,
  });
  await s.enviar(id, suelta);
  const r = await poner(id, 'cerrada');
  expect(r.statusCode).toBe(409);
  expect(r.json().error.codigo).toBe('conflictos_pendientes');
  await s.pedir('POST', `/api/gestion/conflictos/${suelta.id}/resolucion`, { opcion: 'descartar' });
  expect((await poner(id, 'cerrada')).statusCode).toBe(200);
});

it('rechaza estados y ediciones que no existen', async () => {
  const id = await s.crearEdicion(2024);
  expect((await poner(id, 'otro')).statusCode).toBe(400);
  expect((await poner(randomUUID(), 'cerrada')).statusCode).toBe(404);
});

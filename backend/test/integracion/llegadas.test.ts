import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { atleta, cambio, servidorDePrueba } from './ayuda.ts';

const s = servidorDePrueba();

it('celebra una carrera completa', async () => {
  const id = await s.crearEdicion(2026);
  const [a, b] = [atleta(1), atleta(2)];
  const cronoId = randomUUID();
  const iniciadoEn = '2026-12-31T17:00:00.123Z';
  await s.enviar(
    id,
    cambio('participante.crear', a),
    cambio('participante.crear', b),
    cambio('crono.iniciar', { cronoId, iniciadoEn, acumuladoMs: 0 }),
  );
  expect((await s.estado(id)).edicion.crono).toEqual({
    estado: 'en_marcha',
    id: cronoId,
    iniciadoEn,
    acumuladoMs: 0,
  });

  const llegadaId = randomUUID();
  const registrar = cambio(
    'llegada.registrar',
    { llegadaId, participanteId: a.participanteId, dorsal: 1, cronoId, tiempoMs: 1_834_210 },
    { hechoEn: '2026-12-31T17:30:34.333Z' },
  );
  const r = await s.enviar(id, registrar);
  // El tiempo es el del instante en que se registró, aunque llegue más tarde al servidor.
  expect(r.llegadas).toEqual([
    {
      id: llegadaId,
      participanteId: a.participanteId,
      tiempoMs: 1_834_210,
      registradaEn: '2026-12-31T17:30:34.333Z',
    },
  ]);

  const pausa = await s.enviar(id, cambio('crono.pausar', { cronoId, acumuladoMs: 2_000_000 }));
  expect(pausa.edicion.crono).toEqual({
    estado: 'pausado',
    id: cronoId,
    iniciadoEn: null,
    acumuladoMs: 2_000_000,
  });
  const cero = await s.enviar(id, cambio('crono.reiniciar', {}));
  expect(cero.edicion.crono.estado).toBe('detenido');
  expect(cero.llegadas).toHaveLength(1);

  const borrada = await s.enviar(id, cambio('llegada.borrar', { llegadaId }));
  expect(borrada.llegadas).toEqual([]);
});

it('registrar dos veces al mismo atleta a la vez deja una llegada y un conflicto', async () => {
  const id = await s.crearEdicion(2025);
  const a = atleta(1);
  await s.enviar(id, cambio('participante.crear', a));
  const llega = (tiempoMs: number) =>
    cambio('llegada.registrar', {
      llegadaId: randomUUID(),
      participanteId: a.participanteId,
      dorsal: 1,
      cronoId: null,
      tiempoMs,
    });
  await Promise.all([s.enviar(id, llega(10)), s.enviar(id, llega(20))]);
  const final = await s.estado(id);
  expect(final.llegadas).toHaveLength(1);
  expect(final.conflictos).toHaveLength(1);
  expect(final.conflictos[0]?.motivo).toBe('llegada_duplicada');
});

it('da la hora del servidor sin caché', async () => {
  const r = await s.pedir('GET', '/api/gestion/hora');
  expect(r.json()).toEqual({ ahora: s.ahora.toISOString() });
  expect(r.headers['cache-control']).toBe('no-store');
});

import { randomUUID } from 'node:crypto';
import type { Cambio, Resolucion } from '@ssp/shared/cambios';
import { describe, expect, it } from 'vitest';
import { atleta, cambio, servidorDePrueba } from './ayuda.ts';

const s = servidorDePrueba();
const A = { dispositivoId: '00000000-0000-4000-8000-00000000000a' };
const B = { dispositivoId: '00000000-0000-4000-8000-00000000000b' };
const INICIO = '2026-12-31T17:00:00.000Z';

const resolver = (c: Cambio, resolucion: Resolucion) =>
  s.pedir('POST', `/api/gestion/conflictos/${c.id}/resolucion`, resolucion);

const llega = (
  datos: Partial<Extract<Cambio, { tipo: 'llegada.registrar' }>['datos']> & { dorsal: number },
  extra = B,
) =>
  cambio(
    'llegada.registrar',
    { llegadaId: randomUUID(), participanteId: null, cronoId: null, tiempoMs: 1000, ...datos },
    extra,
  );

describe('dorsal dado a dos personas sin conexión', () => {
  it('conserva las dos inscripciones y aplica las llegadas que dependían del conflicto', async () => {
    const id = await s.crearEdicion(2001);
    const [ana, eva] = [atleta(5, 'Ana', 'F'), atleta(5, 'Eva', 'F')];
    await s.enviar(id, cambio('participante.crear', ana, A));
    const crearEva = cambio('participante.crear', eva, B);
    const llegaEva = llega({ dorsal: 5, participanteId: eva.participanteId, tiempoMs: 777 });
    const r = await s.enviar(id, crearEva, llegaEva);
    expect(r.resultados.map((x) => x.motivo)).toEqual(['dorsal_duplicado', 'participante_no_existe']);
    expect(r.participantes).toHaveLength(1);
    expect(r.conflictos).toHaveLength(2);
    expect(r.conflictos[0]?.cambio).toEqual(crearEva);

    const ocupado = await resolver(crearEva, { opcion: 'cambiar_dorsal', dorsal: 5 });
    expect(ocupado.statusCode).toBe(409);
    expect((await s.estado(id)).conflictos).toHaveLength(2);

    const bien = await resolver(crearEva, { opcion: 'cambiar_dorsal', dorsal: 6 });
    expect(bien.statusCode).toBe(200);
    expect(bien.json().conflictos).toEqual([]);
    expect(bien.json().participantes).toHaveLength(2);
    expect(bien.json().llegadas).toMatchObject([{ participanteId: eva.participanteId, tiempoMs: 777 }]);
  });
});

it('asigna una llegada con dorsal desconocido', async () => {
  const id = await s.crearEdicion(2002);
  const c = llega({ dorsal: 40 });
  expect((await s.enviar(id, c)).resultados[0]?.motivo).toBe('dorsal_desconocido');
  const p = atleta(4);
  await s.enviar(id, cambio('participante.crear', p, A));
  const r = await resolver(c, { opcion: 'asignar_dorsal', dorsal: 4 });
  expect(r.json().llegadas).toMatchObject([{ participanteId: p.participanteId }]);
});

it('aplica sola una llegada desconocida cuando se inscribe ese dorsal', async () => {
  const id = await s.crearEdicion(2003);
  await s.enviar(id, llega({ dorsal: 40, tiempoMs: 55 }));
  const r = await s.enviar(id, cambio('participante.crear', atleta(40), A));
  expect(r.conflictos).toEqual([]);
  expect(r.llegadas).toMatchObject([{ tiempoMs: 55 }]);
});

it('elige entre dos tiempos del mismo atleta', async () => {
  const id = await s.crearEdicion(2004);
  await s.enviar(id, cambio('participante.crear', atleta(1), A), llega({ dorsal: 1, tiempoMs: 100 }, A));
  const [uno, dos] = [llega({ dorsal: 1, tiempoMs: 90 }), llega({ dorsal: 1, tiempoMs: 80 })];
  await s.enviar(id, uno, dos);
  const cambiado = await resolver(uno, { opcion: 'usar_este_tiempo' });
  expect(cambiado.json().llegadas).toMatchObject([{ tiempoMs: 90 }]);
  const igual = await resolver(dos, { opcion: 'descartar' });
  expect(igual.json().llegadas).toMatchObject([{ tiempoMs: 90 }]);
  expect(igual.json().conflictos).toEqual([]);
});

describe('dos inicios del crono', () => {
  const preparar = async (anio: number) => {
    const id = await s.crearEdicion(anio);
    await s.enviar(
      id,
      cambio('participante.crear', atleta(1), A),
      cambio('crono.iniciar', { cronoId: randomUUID(), iniciadoEn: INICIO, acumuladoMs: 0 }, A),
    );
    const cronoB = randomUUID();
    const iniciar = cambio(
      'crono.iniciar',
      { cronoId: cronoB, iniciadoEn: '2026-12-31T17:00:10.000Z', acumuladoMs: 0 },
      B,
    );
    const meta = llega({ dorsal: 1, cronoId: cronoB, tiempoMs: 1_790_000 });
    const r = await s.enviar(id, iniciar, meta);
    expect(r.resultados.map((x) => x.motivo)).toEqual(['crono_ya_en_marcha', 'crono_distinto']);
    return { iniciar, meta };
  };

  it('usar el otro inicio aplica también sus llegadas', async () => {
    const { iniciar } = await preparar(2005);
    const r = (await resolver(iniciar, { opcion: 'usar_este_inicio' })).json();
    expect(r.edicion.crono.iniciadoEn).toBe('2026-12-31T17:00:10.000Z');
    expect(r.conflictos).toEqual([]);
    expect(r.llegadas).toMatchObject([{ tiempoMs: 1_790_000 }]);
  });

  it('descartarlo permite recalcular sus llegadas', async () => {
    const { iniciar, meta } = await preparar(2006);
    await resolver(iniciar, { opcion: 'descartar' });
    const r = (await resolver(meta, { opcion: 'recalcular' })).json();
    expect(r.llegadas).toMatchObject([{ tiempoMs: 1_800_000 }]);
    expect(r.conflictos).toEqual([]);
  });
});

it('muestra el siguiente motivo si al resolver uno aparece otro', async () => {
  const id = await s.crearEdicion(2007);
  const c = llega({ dorsal: 99, tiempoMs: 5 });
  await s.enviar(id, cambio('participante.crear', atleta(1), A), llega({ dorsal: 1 }, A), c);
  const r = await resolver(c, { opcion: 'asignar_dorsal', dorsal: 1 });
  expect(r.statusCode).toBe(200);
  expect(r.json().conflictos).toMatchObject([
    { motivo: 'llegada_duplicada', cambio: { datos: { dorsal: 1 } } },
  ]);
});

it('no resuelve dos veces ni lo que no es un conflicto', async () => {
  const id = await s.crearEdicion(2008);
  const c = llega({ dorsal: 1 });
  await s.enviar(id, c);
  expect((await resolver(c, { opcion: 'descartar' })).statusCode).toBe(200);
  expect((await resolver(c, { opcion: 'descartar' })).statusCode).toBe(404);
});

it('conserva los datos de dos dispositivos que envían a la vez', async () => {
  const id = await s.crearEdicion(2009);
  const lote = (dispositivo: typeof A, desde: number) =>
    Array.from({ length: 60 }, (_, i) => cambio('participante.crear', atleta(desde + i), dispositivo));
  await Promise.all([s.enviar(id, ...lote(A, 0)), s.enviar(id, ...lote(B, 30))]);
  const final = await s.estado(id);
  expect(final.participantes).toHaveLength(90);
  expect(final.conflictos).toHaveLength(30);
});

import { aplicarCambio, resolverConflicto } from '@ssp/shared/aplicar';
import type { Cambio, EstadoCarrera, Motivo, Resolucion } from '@ssp/shared/cambios';
import { CRONO_DETENIDO, type Crono } from '@ssp/shared/crono';
import { describe, expect, it } from 'vitest';

const HORA = '2026-12-31T17:30:00.000Z';
const EN_MARCHA: Crono = {
  estado: 'en_marcha',
  id: 'crono-1',
  iniciadoEn: '2026-12-31T17:00:00.000Z',
  acumuladoMs: 0,
};
const ana = { id: 'p-ana', dorsal: 1, nombre: 'Ana', categoria: 'F' as const };
const luis = { id: 'p-luis', dorsal: 2, nombre: 'Luis', categoria: 'M' as const };

function estado(parcial: Partial<EstadoCarrera> & { crono?: Crono; cerrada?: boolean } = {}): EstadoCarrera {
  return {
    edicion: {
      id: 'e1',
      anio: 2026,
      fecha: '2026-12-31',
      estado: parcial.cerrada ? 'cerrada' : 'abierta',
      version: 0,
      crono: parcial.crono ?? CRONO_DETENIDO,
    },
    participantes: parcial.participantes ?? [ana, luis],
    llegadas: parcial.llegadas ?? [],
  };
}

type Accion = Pick<Cambio, 'tipo' | 'datos'>;
const cambio = (accion: Accion): Cambio =>
  ({ id: 'cambio', dispositivoId: 'd1', hechoEn: HORA, ...accion }) as Cambio;

function aplicado(e: EstadoCarrera, accion: Accion): EstadoCarrera {
  const r = aplicarCambio(e, cambio(accion));
  if (!r.aplicado) throw new Error(`Conflicto inesperado: ${r.motivo}`);
  return r.estado;
}
function motivo(e: EstadoCarrera, accion: Accion): Motivo | null {
  const r = aplicarCambio(e, cambio(accion));
  return r.aplicado ? null : r.motivo;
}

const llegada = (extra: Partial<Extract<Cambio, { tipo: 'llegada.registrar' }>['datos']> = {}): Accion => ({
  tipo: 'llegada.registrar',
  datos: {
    llegadaId: 'l1',
    participanteId: ana.id,
    dorsal: 1,
    cronoId: 'crono-1',
    tiempoMs: 1_800_000,
    ...extra,
  },
});

describe('participantes', () => {
  const eva = { participanteId: 'p-eva', dorsal: 3, nombre: 'Eva', categoria: 'F' as const };

  it('inscribe y no modifica el estado de partida', () => {
    const antes = estado();
    const despues = aplicado(antes, { tipo: 'participante.crear', datos: eva });
    expect(despues.participantes).toContainEqual({ id: 'p-eva', dorsal: 3, nombre: 'Eva', categoria: 'F' });
    expect(antes.participantes).toHaveLength(2);
  });

  it('avisa de un dorsal repetido al inscribir y al editar', () => {
    expect(motivo(estado(), { tipo: 'participante.crear', datos: { ...eva, dorsal: 1 } })).toBe(
      'dorsal_duplicado',
    );
    expect(
      motivo(estado(), {
        tipo: 'participante.editar',
        datos: { ...eva, participanteId: luis.id, dorsal: 1 },
      }),
    ).toBe('dorsal_duplicado');
  });

  it('edita conservando el dorsal propio y el tiempo', () => {
    const e = aplicado(estado({ crono: EN_MARCHA }), llegada());
    const r = aplicado(e, {
      tipo: 'participante.editar',
      datos: { participanteId: ana.id, dorsal: 1, nombre: 'Ana María', categoria: 'F' },
    });
    expect(r.participantes.find((p) => p.id === ana.id)?.nombre).toBe('Ana María');
    expect(r.llegadas).toHaveLength(1);
  });

  it('no edita a quien ya no existe', () => {
    expect(motivo(estado(), { tipo: 'participante.editar', datos: eva })).toBe('participante_no_existe');
  });

  it('borra al participante con su tiempo, y repetirlo no falla', () => {
    const e = aplicado(estado({ crono: EN_MARCHA }), llegada());
    const borrar: Accion = { tipo: 'participante.borrar', datos: { participanteId: ana.id } };
    const r = aplicado(e, borrar);
    expect(r.participantes).toEqual([luis]);
    expect(r.llegadas).toEqual([]);
    expect(aplicado(r, borrar)).toEqual(r);
  });
});

describe('crono', () => {
  const iniciar = (extra = {}): Accion => ({
    tipo: 'crono.iniciar',
    datos: { cronoId: 'crono-1', iniciadoEn: '2026-12-31T17:00:00.000Z', acumuladoMs: 0, ...extra },
  });

  it('inicia, pausa, reanuda y vuelve a cero sin borrar llegadas', () => {
    const marcha = aplicado(estado(), iniciar());
    expect(marcha.edicion.crono).toEqual(EN_MARCHA);
    const pausa = aplicado(aplicado(marcha, llegada()), {
      tipo: 'crono.pausar',
      datos: { cronoId: 'crono-1', acumuladoMs: 60_000 },
    });
    expect(pausa.edicion.crono).toEqual({
      estado: 'pausado',
      id: 'crono-1',
      iniciadoEn: null,
      acumuladoMs: 60_000,
    });
    const sigue = aplicado(pausa, iniciar({ iniciadoEn: HORA, acumuladoMs: 60_000 }));
    expect(sigue.edicion.crono).toEqual({ ...EN_MARCHA, iniciadoEn: HORA, acumuladoMs: 60_000 });
    const cero = aplicado(sigue, { tipo: 'crono.reiniciar', datos: {} });
    expect(cero.edicion.crono).toEqual(CRONO_DETENIDO);
    expect(cero.llegadas).toHaveLength(1);
  });

  it('no permite dos inicios distintos', () => {
    expect(motivo(estado({ crono: EN_MARCHA }), iniciar({ cronoId: 'otro' }))).toBe('crono_ya_en_marcha');
    const pausado: Crono = { estado: 'pausado', id: 'crono-1', iniciadoEn: null, acumuladoMs: 5 };
    expect(motivo(estado({ crono: pausado }), iniciar({ cronoId: 'otro' }))).toBe('crono_ya_en_marcha');
  });

  it('no pausa un crono distinto', () => {
    const pausar: Accion = { tipo: 'crono.pausar', datos: { cronoId: 'otro', acumuladoMs: 1 } };
    expect(motivo(estado({ crono: EN_MARCHA }), pausar)).toBe('crono_distinto');
    expect(motivo(estado(), pausar)).toBe('crono_distinto');
  });
});

describe('llegadas', () => {
  it('guarda el tiempo y el instante en que se registró', () => {
    const r = aplicado(estado({ crono: EN_MARCHA }), llegada());
    expect(r.llegadas).toEqual([
      { id: 'l1', participanteId: ana.id, tiempoMs: 1_800_000, registradaEn: HORA },
    ]);
  });

  it('busca por dorsal si no conoce al participante', () => {
    const r = aplicado(estado({ crono: EN_MARCHA }), llegada({ participanteId: null, dorsal: 2 }));
    expect(r.llegadas[0]?.participanteId).toBe(luis.id);
  });

  it('distingue sus motivos de conflicto', () => {
    const e = aplicado(estado({ crono: EN_MARCHA }), llegada());
    expect(motivo(e, llegada({ llegadaId: 'l2' }))).toBe('llegada_duplicada');
    expect(motivo(e, llegada({ llegadaId: 'l2', participanteId: 'nadie' }))).toBe('participante_no_existe');
    expect(motivo(e, llegada({ llegadaId: 'l2', participanteId: null, dorsal: 77 }))).toBe(
      'dorsal_desconocido',
    );
    expect(motivo(e, llegada({ llegadaId: 'l2', participanteId: luis.id, cronoId: 'otro' }))).toBe(
      'crono_distinto',
    );
  });

  it('admite una llegada con el crono sin iniciar, como la aplicación original', () => {
    expect(motivo(estado(), llegada({ cronoId: null, tiempoMs: 0 }))).toBeNull();
  });

  it('borra una llegada, y repetirlo no falla', () => {
    const borrar: Accion = { tipo: 'llegada.borrar', datos: { llegadaId: 'l1' } };
    const r = aplicado(aplicado(estado({ crono: EN_MARCHA }), llegada()), borrar);
    expect(r.llegadas).toEqual([]);
    expect(aplicado(r, borrar)).toEqual(r);
  });
});

it('no admite ningún cambio en una edición cerrada', () => {
  const e = estado({ cerrada: true, crono: EN_MARCHA });
  const acciones: Accion[] = [
    { tipo: 'participante.crear', datos: { participanteId: 'x', dorsal: 9, nombre: 'X', categoria: 'M' } },
    {
      tipo: 'participante.editar',
      datos: { participanteId: ana.id, dorsal: 1, nombre: 'X', categoria: 'F' },
    },
    { tipo: 'participante.borrar', datos: { participanteId: ana.id } },
    { tipo: 'crono.iniciar', datos: { cronoId: 'x', iniciadoEn: HORA, acumuladoMs: 0 } },
    { tipo: 'crono.pausar', datos: { cronoId: 'crono-1', acumuladoMs: 1 } },
    { tipo: 'crono.reiniciar', datos: {} },
    llegada(),
    { tipo: 'llegada.borrar', datos: { llegadaId: 'l1' } },
  ];
  for (const a of acciones) expect(motivo(e, a), a.tipo).toBe('edicion_cerrada');
});

describe('resolverConflicto', () => {
  const resolver = (e: EstadoCarrera, accion: Accion, m: Motivo, r: Resolucion) =>
    resolverConflicto(e, cambio(accion), m, r);
  const crearRepetido: Accion = {
    tipo: 'participante.crear',
    datos: { participanteId: 'p-eva', dorsal: 1, nombre: 'Eva', categoria: 'F' },
  };

  it('descarta sin tocar nada', () => {
    const e = estado();
    expect(resolver(e, crearRepetido, 'dorsal_duplicado', { opcion: 'descartar' })).toEqual({
      descartado: true,
    });
  });

  it('cambia el dorsal, y sigue en conflicto si también está ocupado', () => {
    const e = estado();
    const bien = resolver(e, crearRepetido, 'dorsal_duplicado', { opcion: 'cambiar_dorsal', dorsal: 9 });
    expect('estado' in bien && bien.estado.participantes.find((p) => p.id === 'p-eva')?.dorsal).toBe(9);
    expect(resolver(e, crearRepetido, 'dorsal_duplicado', { opcion: 'cambiar_dorsal', dorsal: 2 })).toEqual({
      rechazado: 'dorsal_duplicado',
    });
  });

  it('asigna un dorsal a una llegada sin dueño', () => {
    const r = resolver(
      estado({ crono: EN_MARCHA }),
      llegada({ participanteId: null, dorsal: 77 }),
      'dorsal_desconocido',
      { opcion: 'asignar_dorsal', dorsal: 2 },
    );
    expect('estado' in r && r.estado.llegadas[0]?.participanteId).toBe(luis.id);
  });

  it('sustituye el tiempo de una llegada repetida', () => {
    const e = aplicado(estado({ crono: EN_MARCHA }), llegada());
    const r = resolver(e, llegada({ llegadaId: 'l2', tiempoMs: 1000 }), 'llegada_duplicada', {
      opcion: 'usar_este_tiempo',
    });
    expect('estado' in r && r.estado.llegadas).toEqual([
      { id: 'l2', participanteId: ana.id, tiempoMs: 1000, registradaEn: HORA },
    ]);
  });

  it('usa el tiempo de un crono distinto o lo recalcula con el del servidor', () => {
    const e = estado({ crono: EN_MARCHA });
    const otra = llegada({ cronoId: 'otro', tiempoMs: 5 });
    const suyo = resolver(e, otra, 'crono_distinto', { opcion: 'usar_este_tiempo' });
    expect('estado' in suyo && suyo.estado.llegadas[0]?.tiempoMs).toBe(5);
    const nuevo = resolver(e, otra, 'crono_distinto', { opcion: 'recalcular' });
    expect('estado' in nuevo && nuevo.estado.llegadas[0]?.tiempoMs).toBe(1_800_000);
  });

  it('no recalcula si el crono se ha pausado alguna vez', () => {
    const e = estado({ crono: { ...EN_MARCHA, acumuladoMs: 1 } });
    expect(resolver(e, llegada({ cronoId: 'otro' }), 'crono_distinto', { opcion: 'recalcular' })).toEqual({
      rechazado: 'crono_distinto',
    });
  });

  it('usa el otro inicio del crono', () => {
    const iniciar: Accion = {
      tipo: 'crono.iniciar',
      datos: { cronoId: 'otro', iniciadoEn: HORA, acumuladoMs: 0 },
    };
    const r = resolver(estado({ crono: EN_MARCHA }), iniciar, 'crono_ya_en_marcha', {
      opcion: 'usar_este_inicio',
    });
    expect('estado' in r && r.estado.edicion.crono).toEqual({ ...EN_MARCHA, id: 'otro', iniciadoEn: HORA });
  });

  it('reintenta tras reabrir la edición, pero no mientras siga cerrada', () => {
    const accion: Accion = { tipo: 'participante.borrar', datos: { participanteId: ana.id } };
    expect(resolver(estado({ cerrada: true }), accion, 'edicion_cerrada', { opcion: 'reintentar' })).toEqual({
      rechazado: 'edicion_cerrada',
    });
    expect('estado' in resolver(estado(), accion, 'edicion_cerrada', { opcion: 'reintentar' })).toBe(true);
  });

  it('rechaza una opción que no corresponde al motivo', () => {
    expect(resolver(estado(), crearRepetido, 'dorsal_duplicado', { opcion: 'recalcular' })).toEqual({
      rechazado: 'dorsal_duplicado',
    });
  });
});

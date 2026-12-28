import { CRONO_DETENIDO, type Crono, tiempoCrono } from '@ssp/shared/crono';
import { describe, expect, it } from 'vitest';

const INICIO = Date.parse('2026-12-31T17:00:00.000Z');
const enMarcha = (acumuladoMs = 0): Crono => ({
  estado: 'en_marcha',
  id: 'c1',
  iniciadoEn: new Date(INICIO).toISOString(),
  acumuladoMs,
});

describe('tiempoCrono', () => {
  it('marca cero si está detenido', () => {
    expect(tiempoCrono(CRONO_DETENIDO, INICIO)).toBe(0);
  });

  it('cuenta desde el instante de inicio', () => {
    expect(tiempoCrono(enMarcha(), INICIO + 1234)).toBe(1234);
  });

  it('suma lo acumulado antes de una pausa', () => {
    expect(tiempoCrono(enMarcha(60_000), INICIO + 500)).toBe(60_500);
  });

  it('no avanza en pausa', () => {
    const pausado: Crono = { estado: 'pausado', id: 'c1', iniciadoEn: null, acumuladoMs: 90_000 };
    expect(tiempoCrono(pausado, INICIO + 999_999)).toBe(90_000);
  });

  it('no da tiempos negativos si el reloj va retrasado', () => {
    expect(tiempoCrono(enMarcha(), INICIO - 300)).toBe(0);
  });
});

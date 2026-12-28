import { formatearTiempo } from '@ssp/shared/tiempo';
import { describe, expect, it } from 'vitest';

describe('formatearTiempo', () => {
  it.each([
    [0, '00:00:00.0'],
    [99, '00:00:00.0'],
    [100, '00:00:00.1'],
    [59_999, '00:00:59.9'],
    [60_000, '00:01:00.0'],
    [1_834_210, '00:30:34.2'],
    [3_600_000, '01:00:00.0'],
    [36_000_000, '10:00:00.0'],
  ])('muestra %i ms como %s', (ms, texto) => {
    expect(formatearTiempo(ms)).toBe(texto);
  });

  it('no muestra tiempos negativos', () => {
    expect(formatearTiempo(-500)).toBe('00:00:00.0');
  });
});

import { clasificar, porDorsal, unirLlegadas } from '@ssp/shared/clasificacion';
import { describe, expect, it } from 'vitest';

const fila = (dorsal: number, categoria: 'M' | 'F', tiempoMs: number) => ({
  dorsal,
  nombre: `N${dorsal}`,
  categoria,
  tiempoMs,
});

describe('clasificar', () => {
  const filas = [fila(1, 'M', 300), fila(2, 'F', 100), fila(3, 'M', 200), fila(4, 'F', 400)];

  it('ordena por tiempo y numera las posiciones', () => {
    expect(clasificar(filas, 'general').map((f) => [f.posicion, f.dorsal])).toEqual([
      [1, 2],
      [2, 3],
      [3, 1],
      [4, 4],
    ]);
  });

  it('calcula la posición dentro de cada categoría', () => {
    expect(clasificar(filas, 'M').map((f) => [f.posicion, f.dorsal])).toEqual([
      [1, 3],
      [2, 1],
    ]);
    expect(clasificar(filas, 'F').map((f) => [f.posicion, f.dorsal])).toEqual([
      [1, 2],
      [2, 4],
    ]);
  });

  it('respeta el orden recibido si los tiempos son iguales', () => {
    const iguales = [fila(9, 'M', 100), fila(3, 'M', 100)];
    expect(clasificar(iguales, 'general').map((f) => f.dorsal)).toEqual([9, 3]);
  });

  it('no modifica la lista recibida', () => {
    const copia = structuredClone(filas);
    clasificar(filas, 'general');
    expect(filas).toEqual(copia);
  });
});

describe('unirLlegadas', () => {
  const participantes = [
    { id: 'a', dorsal: 1, nombre: 'Ana', categoria: 'F' as const },
    { id: 'b', dorsal: 2, nombre: 'Luis', categoria: 'M' as const },
    { id: 'c', dorsal: 3, nombre: 'Eva', categoria: 'F' as const },
  ];
  const llegada = (id: string, participanteId: string, tiempoMs: number, segundo: number) => ({
    id,
    participanteId,
    tiempoMs,
    registradaEn: `2026-12-31T17:30:0${segundo}.000Z`,
  });

  it('ordena por milisegundos y desempata por orden de registro', () => {
    const r = unirLlegadas({
      participantes,
      llegadas: [llegada('z', 'a', 1050, 5), llegada('y', 'b', 1050, 4), llegada('x', 'c', 1049, 6)],
    });
    expect(r.map((f) => f.dorsal)).toEqual([3, 2, 1]);
  });

  it('desempata por identificador si coincide todo lo demás', () => {
    const r = unirLlegadas({ participantes, llegadas: [llegada('z', 'a', 1, 1), llegada('y', 'b', 1, 1)] });
    expect(r.map((f) => f.dorsal)).toEqual([2, 1]);
  });
});

it('porDorsal ordena numéricamente', () => {
  expect([{ dorsal: 10 }, { dorsal: 9 }, { dorsal: 0 }].sort(porDorsal)).toEqual([
    { dorsal: 0 },
    { dorsal: 9 },
    { dorsal: 10 },
  ]);
});

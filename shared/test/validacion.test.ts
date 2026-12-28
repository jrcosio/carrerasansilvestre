import {
  categoria,
  contrasenaNueva,
  dorsal,
  formatearDorsal,
  leerDorsal,
  nombre,
  nuevaEdicion,
  tiempoMs,
} from '@ssp/shared/validacion';
import { describe, expect, it } from 'vitest';

const vale = (esquema: { safeParse(v: unknown): { success: boolean } }, valor: unknown) =>
  esquema.safeParse(valor).success;

describe('dorsal', () => {
  it.each([0, 1, 99_999])('admite %s', (v) => expect(vale(dorsal, v)).toBe(true));
  it.each([-1, 1.5, 100_000, Number.NaN, '7', null])('rechaza %s', (v) =>
    expect(vale(dorsal, v)).toBe(false),
  );

  it.each([
    ['0', 0],
    [' 12 ', 12],
    ['007', 7],
  ])('lee «%s» del teclado', (texto, valor) => expect(leerDorsal(texto)).toBe(valor));
  it.each(['', '  ', '-3', '1.5', '1e3', 'abc', '100000'])('no lee «%s»', (texto) =>
    expect(leerDorsal(texto)).toBeNull(),
  );
});

describe('formatearDorsal', () => {
  it.each([
    [0, '000'],
    [7, '007'],
    [12, '012'],
    [100, '100'],
    [1000, '1000'],
  ])('muestra %i como %s, y se puede volver a teclear', (numero, texto) => {
    expect(formatearDorsal(numero)).toBe(texto);
    expect(leerDorsal(texto)).toBe(numero);
  });
});

describe('nombre', () => {
  it('quita los espacios de los extremos', () => expect(nombre.parse('  Íñigo Peña  ')).toBe('Íñigo Peña'));
  it('admite 120 caracteres', () => expect(vale(nombre, 'a'.repeat(120))).toBe(true));
  it.each(['', '   ', 'a'.repeat(121)])('rechaza vacío o demasiado largo', (v) =>
    expect(vale(nombre, v)).toBe(false),
  );
});

describe('categoria', () => {
  it.each(['M', 'F'])('admite %s', (v) => expect(vale(categoria, v)).toBe(true));
  it.each(['', 'X', 'm', null])('rechaza %s', (v) => expect(vale(categoria, v)).toBe(false));
});

describe('tiempoMs', () => {
  it.each([0, 1_834_210])('admite %s', (v) => expect(vale(tiempoMs, v)).toBe(true));
  it.each([-1, 0.5])('rechaza %s', (v) => expect(vale(tiempoMs, v)).toBe(false));
});

describe('nuevaEdicion', () => {
  it('admite una fecha de su año', () =>
    expect(vale(nuevaEdicion, { anio: 2026, fecha: '2026-12-31' })).toBe(true));
  it.each([
    { anio: 2026, fecha: '2027-01-01' },
    { anio: 2026, fecha: '2026-02-30' },
    { anio: 1999, fecha: '1999-12-31' },
    { anio: 2101, fecha: '2101-12-31' },
    { anio: 2026, fecha: '31/12/2026' },
  ])('rechaza %o', (v) => expect(vale(nuevaEdicion, v)).toBe(false));
});

describe('contrasenaNueva', () => {
  it.each(['a'.repeat(10), 'a'.repeat(200)])('admite de 10 a 200 caracteres', (v) =>
    expect(vale(contrasenaNueva, v)).toBe(true),
  );
  it.each(['a'.repeat(9), 'a'.repeat(201)])('rechaza el resto', (v) =>
    expect(vale(contrasenaNueva, v)).toBe(false),
  );
});

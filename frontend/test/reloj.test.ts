import { describe, expect, it } from 'vitest';
import { crearReloj } from '../src/datos/reloj.ts';

const SERVIDOR = Date.parse('2026-12-31T17:00:00.000Z');

/** Simula un dispositivo con el reloj desviado y una red con retrasos de ida y de vuelta. */
function simular(desviacion: number) {
  let real = SERVIDOR;
  let desvio = desviacion;
  const local = () => real + desvio;
  const reloj = crearReloj(local);
  return {
    reloj,
    medir(ida: number, vuelta: number) {
      const envio = local();
      real += ida;
      const horaServidor = real;
      real += vuelta;
      reloj.anotar({ envio, recepcion: local(), servidor: horaServidor });
    },
    pasar: (ms: number) => {
      real += ms;
    },
    cambiarReloj: (ms: number) => {
      desvio += ms;
    },
    error: () => Math.abs(reloj.ahora() - real),
  };
}

describe('reloj', () => {
  it.each([0, 45_000, -3 * 60_000, 24 * 3_600_000])('corrige un reloj desviado %i ms', (desviacion) => {
    const s = simular(desviacion);
    s.medir(40, 40);
    expect(s.error()).toBeLessThanOrEqual(1);
  });

  it('con una red lenta y desigual no se desvía más de la mitad del viaje', () => {
    const s = simular(12_345);
    s.medir(900, 50);
    expect(s.error()).toBeLessThanOrEqual(475);
  });

  it('se queda con la mejor medida', () => {
    const s = simular(5000);
    s.medir(20, 20);
    s.medir(900, 50);
    s.medir(10, 700);
    expect(s.error()).toBeLessThanOrEqual(1);
  });

  it('si cambian la hora del dispositivo, olvida las medidas anteriores', () => {
    const s = simular(0);
    s.medir(10, 10);
    s.cambiarReloj(3_600_000);
    s.pasar(5000);
    s.medir(100, 100);
    expect(s.error()).toBeLessThanOrEqual(1);
  });

  it('continúa con la última corrección guardada', () => {
    const reloj = crearReloj(() => SERVIDOR + 60_000, { desfase: -60_000, viaje: 80 });
    expect(reloj.ahora()).toBe(SERVIDOR);
  });

  it('ignora medidas imposibles', () => {
    const reloj = crearReloj(() => SERVIDOR);
    reloj.anotar({ envio: 100, recepcion: 50, servidor: 999 });
    expect(reloj.ahora()).toBe(SERVIDOR);
  });
});

export type EstadoCrono = 'detenido' | 'en_marcha' | 'pausado';

/**
 * No guarda un contador, sino el instante de inicio y lo acumulado antes de la última pausa. Por eso
 * recargar o cerrar la página no afecta al tiempo.
 */
export type Crono = {
  estado: EstadoCrono;
  /** Identifica la cuenta actual. Cambia cada vez que se inicia desde cero. */
  id: string | null;
  iniciadoEn: string | null;
  acumuladoMs: number;
};

export const CRONO_DETENIDO: Crono = { estado: 'detenido', id: null, iniciadoEn: null, acumuladoMs: 0 };

/** `ahoraMs` debe ser la hora del servidor, no la del dispositivo sin corregir. */
export function tiempoCrono(crono: Crono, ahoraMs: number): number {
  if (crono.estado !== 'en_marcha' || crono.iniciadoEn === null) return crono.acumuladoMs;
  return crono.acumuladoMs + Math.max(0, Math.round(ahoraMs - Date.parse(crono.iniciadoEn)));
}

import type { Categoria, EstadoCarrera } from './cambios.ts';

export type Filtro = 'general' | Categoria;
export type FilaLlegada = { dorsal: number; nombre: string; categoria: Categoria; tiempoMs: number };

/** Une cada llegada con su atleta. Orden: tiempo, instante de registro e identificador. */
export function unirLlegadas({
  participantes,
  llegadas,
}: Pick<EstadoCarrera, 'participantes' | 'llegadas'>): (FilaLlegada & { llegadaId: string })[] {
  const porId = new Map(participantes.map((p) => [p.id, p]));
  return llegadas
    .toSorted(
      (a, b) => a.tiempoMs - b.tiempoMs || comparar(a.registradaEn, b.registradaEn) || comparar(a.id, b.id),
    )
    .flatMap((l) => {
      const p = porId.get(l.participanteId);
      if (!p) return [];
      const { dorsal, nombre, categoria } = p;
      return [{ llegadaId: l.id, dorsal, nombre, categoria, tiempoMs: l.tiempoMs }];
    });
}

/** Filtra por categoría y numera las posiciones dentro de esa clasificación. */
export function clasificar<T extends FilaLlegada>(filas: T[], filtro: Filtro): (T & { posicion: number })[] {
  return filas
    .filter((f) => filtro === 'general' || f.categoria === filtro)
    .toSorted((a, b) => a.tiempoMs - b.tiempoMs)
    .map((f, i) => ({ ...f, posicion: i + 1 }));
}

export const porDorsal = (a: { dorsal: number }, b: { dorsal: number }) => a.dorsal - b.dorsal;

const comparar = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

import type { FilaLlegada, Filtro } from './clasificacion.ts';
import { formatearTiempo } from './tiempo.ts';

/** Mismo formato que la aplicación original: BOM, punto y coma y nombre entre comillas. */
export function generarCsv(filas: (FilaLlegada & { posicion: number })[]): string {
  const lineas = filas.map((f) =>
    [
      f.posicion,
      f.dorsal,
      `"${f.nombre.replaceAll('"', '""')}"`,
      f.categoria === 'M' ? 'Masculino' : 'Femenino',
      formatearTiempo(f.tiempoMs),
    ].join(';'),
  );
  return `\uFEFF${['Posicion;Dorsal;Nombre;Sexo;Tiempo', ...lineas].join('\n')}\n`;
}

export const nombreCsv = (anio: number, filtro: Filtro) => `clasificacion_${filtro}_${anio}.csv`;

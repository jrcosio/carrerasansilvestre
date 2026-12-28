import { readFileSync } from 'node:fs';
import { clasificar } from '@ssp/shared/clasificacion';
import { generarCsv, nombreCsv } from '@ssp/shared/csv';
import { expect, it } from 'vitest';

type Fila = { dorsal: number; nombre: string; categoria: 'M' | 'F'; tiempoMs: number };

/** Ejecuta la función `descargar` de la aplicación original para usar su salida como referencia. */
async function csvOriginal(filas: Fila[], tipo: 'general' | 'M' | 'F'): Promise<string> {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const tomar = (nombre: string) => {
    const inicio = html.indexOf(`function ${nombre}(`);
    return html.slice(inicio, html.indexOf('\n        }', inicio) + 10);
  };
  let contenido: Blob | undefined;
  const nodo = { click() {}, appendChild() {}, removeChild() {} };
  const correr = new Function(
    'clasificacion',
    'toast',
    'URL',
    'document',
    `${tomar('formatTime')}\n${tomar('descargar')}\ndescargar(${JSON.stringify(tipo)});`,
  );
  correr(
    filas.map((f) => ({ dorsal: f.dorsal, nombre: f.nombre, sexo: f.categoria, tiempo: f.tiempoMs })),
    () => {},
    {
      createObjectURL: (b: Blob) => {
        contenido = b;
        return '';
      },
    },
    { createElement: () => nodo, body: nodo },
  );
  if (!contenido) throw new Error('La aplicación original no generó el CSV');
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(await contenido.arrayBuffer());
}

const FILAS: Fila[] = [
  { dorsal: 12, nombre: 'Íñigo Señas; Peña', categoria: 'M', tiempoMs: 1_834_210 },
  { dorsal: 0, nombre: 'Begoña Güemes', categoria: 'F', tiempoMs: 1_799_999 },
  { dorsal: 7, nombre: 'Luis', categoria: 'M', tiempoMs: 3_600_000 },
];

it.each(['general', 'M', 'F'] as const)(
  'da el mismo fichero que la aplicación original (%s)',
  async (tipo) => {
    expect(generarCsv(clasificar(FILAS, tipo))).toBe(await csvOriginal(FILAS, tipo));
  },
);

it('duplica las comillas del nombre para que Excel lo lea bien', () => {
  const filas = clasificar(
    [{ dorsal: 1, nombre: 'Ana "La Purriega"', categoria: 'F', tiempoMs: 0 }],
    'general',
  );
  expect(generarCsv(filas)).toContain('1;1;"Ana ""La Purriega""";Femenino;00:00:00.0\n');
});

it('incluye el año en el nombre del fichero', () => {
  expect(nombreCsv(2026, 'general')).toBe('clasificacion_general_2026.csv');
  expect(nombreCsv(2026, 'F')).toBe('clasificacion_F_2026.csv');
});

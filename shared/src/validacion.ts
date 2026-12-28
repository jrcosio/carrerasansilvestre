import { z } from 'zod';

export const DORSAL_MAXIMO = 99_999;
export const NOMBRE_MAXIMO = 120;
export const CONTRASENA_MINIMA = 10;

export const dorsal = z.int().min(0).max(DORSAL_MAXIMO);
export const nombre = z.string().trim().min(1).max(NOMBRE_MAXIMO);
export const categoria = z.enum(['M', 'F']);
export const tiempoMs = z.int().min(0);
export const anio = z.int().min(2000).max(2100);
export const fecha = z.iso.date();
export const estadoEdicion = z.enum(['abierta', 'cerrada']);
export const contrasenaNueva = z.string().min(CONTRASENA_MINIMA).max(200);

export const nuevaEdicion = z.object({ anio, fecha }).refine((e) => e.fecha.startsWith(`${e.anio}-`), {
  path: ['fecha'],
  error: 'La fecha debe ser de ese año',
});

/** El dorsal como se lee en el papel: tres cifras como mínimo. Por dentro sigue siendo un número. */
export const formatearDorsal = (numero: number) => String(numero).padStart(3, '0');

/** Convierte lo tecleado en un dorsal, o `null` si no lo es. */
export function leerDorsal(texto: string): number | null {
  const limpio = texto.trim();
  if (!/^\d+$/.test(limpio)) return null;
  const numero = Number(limpio);
  return numero <= DORSAL_MAXIMO ? numero : null;
}

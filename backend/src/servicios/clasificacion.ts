import { unirLlegadas } from '@ssp/shared/clasificacion';
import { desc, eq } from 'drizzle-orm';
import type { BaseDatos } from '../bd/conexion.ts';
import { edicion } from '../bd/esquema.ts';
import { noEncontrado } from '../errores.ts';
import { leerCarrera } from './estado.ts';

type Publicada = { etiqueta: string; cuerpo: string };

/**
 * Clasificación pública. Guarda en memoria el texto de cada versión, de modo que con cientos de visitantes
 * cada petición solo consulta la versión de la edición.
 */
export function crearClasificacion(bd: BaseDatos) {
  const memoria = new Map<string, Publicada>();

  return {
    async anios() {
      return bd
        .select({ anio: edicion.anio, fecha: edicion.fecha, estado: edicion.estado })
        .from(edicion)
        .orderBy(desc(edicion.anio));
    },

    async deAnio(anio: number): Promise<Publicada> {
      const [version] = await bd
        .select({ id: edicion.id, version: edicion.version })
        .from(edicion)
        .where(eq(edicion.anio, anio));
      if (!version) throw noEncontrado(`No hay datos de ${anio}`);
      const etiqueta = `W/"${version.id}-${version.version}"`;
      const guardada = memoria.get(version.id);
      if (guardada?.etiqueta === etiqueta) return guardada;

      const nueva = await bd.transaction(
        async (tx) => {
          const [fila] = await tx.select().from(edicion).where(eq(edicion.id, version.id));
          if (!fila) throw noEncontrado(`No hay datos de ${anio}`);
          const llegadas = unirLlegadas(await leerCarrera(tx, fila)).map(
            ({ dorsal, nombre, categoria, tiempoMs }) => ({ dorsal, nombre, categoria, tiempoMs }),
          );
          return {
            etiqueta: `W/"${fila.id}-${fila.version}"`,
            cuerpo: JSON.stringify({ anio: fila.anio, fecha: fila.fecha, estado: fila.estado, llegadas }),
          };
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      );
      memoria.set(version.id, nueva);
      return nueva;
    },
  };
}

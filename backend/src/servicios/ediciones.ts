import { randomUUID } from 'node:crypto';
import type { Edicion } from '@ssp/shared/cambios';
import { desc, eq, sql } from 'drizzle-orm';
import type { BaseDatos } from '../bd/conexion.ts';
import { edicion } from '../bd/esquema.ts';
import { ErrorApp } from '../errores.ts';
import { aEdicion, bloquearEdicion, leerConflictos } from './estado.ts';

export function crearEdiciones(bd: BaseDatos) {
  return {
    async listar(): Promise<Edicion[]> {
      return (await bd.select().from(edicion).orderBy(desc(edicion.anio))).map(aEdicion);
    },

    async crear(datos: { anio: number; fecha: string }): Promise<Edicion> {
      const [nueva] = await bd
        .insert(edicion)
        .values({ id: randomUUID(), ...datos })
        .onConflictDoNothing({ target: edicion.anio })
        .returning();
      if (!nueva) {
        throw new ErrorApp(409, 'anio_repetido', `La edición de ${datos.anio} ya existe`, { campo: 'anio' });
      }
      return aEdicion(nueva);
    },

    async cambiarEstado(id: string, estado: Edicion['estado']): Promise<Edicion> {
      return bd.transaction(async (tx) => {
        const actual = await bloquearEdicion(tx, id);
        if (actual.estado === estado) return aEdicion(actual);
        if (estado === 'cerrada' && (await leerConflictos(tx, id)).length > 0) {
          throw new ErrorApp(
            409,
            'conflictos_pendientes',
            'Hay conflictos sin resolver. Resuélvelos antes de cerrar la carrera.',
          );
        }
        const [nueva] = await tx
          .update(edicion)
          .set({ estado, version: sql`${edicion.version} + 1` })
          .where(eq(edicion.id, id))
          .returning();
        return aEdicion(nueva as typeof edicion.$inferSelect);
      });
    },
  };
}

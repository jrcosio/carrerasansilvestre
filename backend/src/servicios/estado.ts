import type { Cambio, Conflicto, Edicion, EstadoCarrera, Motivo } from '@ssp/shared/cambios';
import { and, asc, eq, inArray } from 'drizzle-orm';
import type { BaseDatos, Transaccion } from '../bd/conexion.ts';
import { cambio, edicion, llegada, participante } from '../bd/esquema.ts';
import { noEncontrado } from '../errores.ts';

type Lector = BaseDatos | Transaccion;

export function aEdicion(f: typeof edicion.$inferSelect): Edicion {
  return {
    id: f.id,
    anio: f.anio,
    fecha: f.fecha,
    estado: f.estado,
    version: f.version,
    crono: {
      estado: f.cronoEstado,
      id: f.cronoId,
      iniciadoEn: f.cronoIniciadoEn?.toISOString() ?? null,
      acumuladoMs: f.cronoAcumuladoMs,
    },
  };
}

export async function leerCarrera(bd: Lector, fila: typeof edicion.$inferSelect): Promise<EstadoCarrera> {
  const participantes = await bd
    .select({
      id: participante.id,
      dorsal: participante.dorsal,
      nombre: participante.nombre,
      categoria: participante.categoria,
    })
    .from(participante)
    .where(eq(participante.edicionId, fila.id))
    .orderBy(asc(participante.dorsal));
  const llegadas = await bd
    .select({
      id: llegada.id,
      participanteId: llegada.participanteId,
      tiempoMs: llegada.tiempoMs,
      registradaEn: llegada.registradaEn,
    })
    .from(llegada)
    .innerJoin(participante, eq(participante.id, llegada.participanteId))
    .where(eq(participante.edicionId, fila.id))
    .orderBy(asc(llegada.tiempoMs), asc(llegada.registradaEn), asc(llegada.id));
  return {
    edicion: aEdicion(fila),
    participantes,
    llegadas: llegadas.map((l) => ({ ...l, registradaEn: l.registradaEn.toISOString() })),
  };
}

/** Bloquea la edición hasta el final de la transacción: los cambios se aplican de uno en uno. */
export async function bloquearEdicion(tx: Transaccion, id: string) {
  const [fila] = await tx.select().from(edicion).where(eq(edicion.id, id)).for('update');
  if (!fila) throw noEncontrado('Esa edición no existe');
  return fila;
}

export async function leerConflictos(
  bd: Lector,
  edicionId: string,
  motivos?: Motivo[],
): Promise<Conflicto[]> {
  const filas = await bd
    .select()
    .from(cambio)
    .where(
      and(
        eq(cambio.edicionId, edicionId),
        eq(cambio.estado, 'conflicto'),
        motivos ? inArray(cambio.motivo, motivos) : undefined,
      ),
    )
    .orderBy(asc(cambio.orden));
  return filas.map((f) => ({ cambio: aCambio(f), motivo: f.motivo as Motivo }));
}

export const aCambio = (f: typeof cambio.$inferSelect) =>
  ({
    id: f.id,
    dispositivoId: f.dispositivoId,
    tipo: f.tipo,
    hechoEn: f.hechoEn.toISOString(),
    datos: f.datos,
  }) as Cambio;

/**
 * Guarda la diferencia entre dos estados consecutivos. Se llama tras cada cambio, así que nunca pasa por un
 * estado intermedio que incumpla las restricciones de la base de datos.
 */
export async function guardarDiferencia(tx: Transaccion, antes: EstadoCarrera, despues: EstadoCarrera) {
  const edicionId = antes.edicion.id;
  const crono = despues.edicion.crono;
  if (antes.edicion.crono !== crono) {
    await tx
      .update(edicion)
      .set({
        cronoEstado: crono.estado,
        cronoId: crono.id,
        cronoIniciadoEn: crono.iniciadoEn ? new Date(crono.iniciadoEn) : null,
        cronoAcumuladoMs: crono.acumuladoMs,
      })
      .where(eq(edicion.id, edicionId));
  }

  const llegadas = diferencia(antes.llegadas, despues.llegadas);
  const participantes = diferencia(antes.participantes, despues.participantes);
  if (llegadas.fuera.length) await tx.delete(llegada).where(inArray(llegada.id, llegadas.fuera));
  if (participantes.fuera.length) {
    await tx.delete(participante).where(inArray(participante.id, participantes.fuera));
  }
  for (const { id, ...datos } of participantes.distintos) {
    await tx.update(participante).set(datos).where(eq(participante.id, id));
  }
  if (participantes.nuevos.length) {
    await tx.insert(participante).values(participantes.nuevos.map((p) => ({ ...p, edicionId })));
  }
  if (llegadas.nuevos.length) {
    await tx
      .insert(llegada)
      .values(llegadas.nuevos.map((l) => ({ ...l, registradaEn: new Date(l.registradaEn) })));
  }
}

function diferencia<T extends { id: string }>(antes: T[], despues: T[]) {
  if (antes === despues) return { fuera: [], nuevos: [], distintos: [] };
  const previos = new Map(antes.map((x) => [x.id, x]));
  const quedan = new Set(despues.map((x) => x.id));
  return {
    fuera: antes.filter((x) => !quedan.has(x.id)).map((x) => x.id),
    nuevos: despues.filter((x) => !previos.has(x.id)),
    distintos: despues.filter((x) => previos.has(x.id) && previos.get(x.id) !== x),
  };
}

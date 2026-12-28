import { aplicarCambio, resolverConflicto } from '@ssp/shared/aplicar';
import type {
  Cambio,
  EstadoCarrera,
  EstadoServidor,
  Motivo,
  Resolucion,
  ResultadoCambio,
} from '@ssp/shared/cambios';
import { eq, inArray } from 'drizzle-orm';
import type { BaseDatos, Transaccion } from '../bd/conexion.ts';
import { edicion, cambio as tablaCambio } from '../bd/esquema.ts';
import { ErrorApp, noEncontrado } from '../errores.ts';
import { aCambio, bloquearEdicion, guardarDiferencia, leerCarrera, leerConflictos } from './estado.ts';

/** Conflictos que pueden arreglarse solos cuando se aplica otro cambio del que dependían. */
const DEPENDIENTES: Motivo[] = ['participante_no_existe', 'dorsal_desconocido', 'crono_distinto'];

export function crearSincronizacion(bd: BaseDatos, ahora: () => Date) {
  async function completo(tx: BaseDatos | Transaccion, carrera: EstadoCarrera): Promise<EstadoServidor> {
    const conflictos = await leerConflictos(tx, carrera.edicion.id);
    return { ...carrera, conflictos, ahora: ahora().toISOString() };
  }

  /** Lee de nuevo tras guardar, para devolver las listas ordenadas y exactamente lo que hay guardado. */
  async function cerrarCon(tx: Transaccion, edicionId: string, version: number) {
    const [fila] = await tx.update(edicion).set({ version }).where(eq(edicion.id, edicionId)).returning();
    if (!fila) throw noEncontrado();
    return completo(tx, await leerCarrera(tx, fila));
  }

  async function reintentarDependientes(tx: Transaccion, inicial: EstadoCarrera) {
    let estado = inicial;
    let aplicados = 0;
    for (let hayAvance = true; hayAvance; ) {
      hayAvance = false;
      for (const { cambio, motivo } of await leerConflictos(tx, estado.edicion.id, DEPENDIENTES)) {
        const r = aplicarCambio(estado, cambio);
        if (r.aplicado) {
          await guardarDiferencia(tx, estado, r.estado);
          await anotar(tx, cambio, 'aplicado', null);
          estado = r.estado;
          aplicados++;
          hayAvance = true;
        } else if (r.motivo !== motivo) {
          await anotar(tx, cambio, 'conflicto', r.motivo);
        }
      }
    }
    return { estado, aplicados };
  }

  const anotar = (
    tx: Transaccion,
    c: Cambio,
    estado: 'aplicado' | 'conflicto' | 'descartado',
    motivo: Motivo | null,
  ) => tx.update(tablaCambio).set({ estado, motivo, datos: c.datos }).where(eq(tablaCambio.id, c.id));

  return {
    async estado(edicionId: string): Promise<EstadoServidor> {
      // En una transacción para que la versión y los datos sean del mismo momento.
      return bd.transaction(
        async (tx) => {
          const [fila] = await tx.select().from(edicion).where(eq(edicion.id, edicionId));
          if (!fila) throw noEncontrado('Esa edición no existe');
          return completo(tx, await leerCarrera(tx, fila));
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      );
    },

    async aplicar(edicionId: string, cambios: Cambio[]) {
      return bd.transaction(async (tx) => {
        const fila = await bloquearEdicion(tx, edicionId);
        let estado = await leerCarrera(tx, fila);
        let version = fila.version;
        let aplicados = 0;

        const ids = cambios.map((c) => c.id);
        const previos = await tx.select().from(tablaCambio).where(inArray(tablaCambio.id, ids));
        const resultados = new Map<string, ResultadoCambio>(
          previos.map((c) => [c.id, { id: c.id, estado: c.estado, motivo: c.motivo }]),
        );

        for (const c of cambios) {
          if (resultados.has(c.id)) continue;
          const r = aplicarCambio(estado, c);
          const resultado: ResultadoCambio = r.aplicado
            ? { id: c.id, estado: 'aplicado', motivo: null }
            : { id: c.id, estado: 'conflicto', motivo: r.motivo };
          await tx.insert(tablaCambio).values({
            ...c,
            edicionId,
            hechoEn: new Date(c.hechoEn),
            recibidoEn: ahora(),
            estado: resultado.estado,
            motivo: resultado.motivo,
          });
          if (r.aplicado) {
            await guardarDiferencia(tx, estado, r.estado);
            estado = r.estado;
            aplicados++;
          }
          resultados.set(c.id, resultado);
          version++;
        }
        if (aplicados > 0) version += (await reintentarDependientes(tx, estado)).aplicados;

        return {
          resultados: cambios.map((c) => resultados.get(c.id) as ResultadoCambio),
          ...(await cerrarCon(tx, edicionId, version)),
        };
      });
    },

    async resolver(cambioId: string, resolucion: Resolucion): Promise<EstadoServidor> {
      return bd.transaction(async (tx) => {
        const [previo] = await tx.select().from(tablaCambio).where(eq(tablaCambio.id, cambioId));
        if (!previo) throw noEncontrado('Ese conflicto no existe');
        const fila = await bloquearEdicion(tx, previo.edicionId);
        // Se vuelve a leer con la edición ya bloqueada: otro dispositivo pudo resolverlo mientras tanto.
        const [actual] = await tx.select().from(tablaCambio).where(eq(tablaCambio.id, cambioId));
        if (actual?.estado !== 'conflicto') throw noEncontrado('Ese conflicto ya está resuelto');

        const motivo = actual.motivo as Motivo;
        const antes = await leerCarrera(tx, fila);
        const c = aCambio(actual);
        const r = resolverConflicto(antes, c, motivo, resolucion);
        let version = fila.version + 1;

        if ('descartado' in r) {
          await anotar(tx, c, 'descartado', motivo);
        } else if ('estado' in r) {
          await guardarDiferencia(tx, antes, r.estado);
          await anotar(tx, r.cambio, 'aplicado', null);
          version += (await reintentarDependientes(tx, r.estado)).aplicados;
        } else if (r.cambio) {
          await anotar(tx, r.cambio, 'conflicto', r.rechazado);
        } else {
          throw new ErrorApp(409, r.rechazado, MENSAJES[r.rechazado]);
        }
        return cerrarCon(tx, fila.id, version);
      });
    },
  };
}

const MENSAJES: Record<Motivo, string> = {
  dorsal_duplicado: 'Ese dorsal ya está ocupado',
  participante_no_existe: 'Ese atleta ya no existe',
  dorsal_desconocido: 'Ese dorsal no está inscrito',
  llegada_duplicada: 'Ese atleta ya tiene tiempo',
  crono_ya_en_marcha: 'El crono ya está en marcha',
  crono_distinto: 'El tiempo se tomó con otro crono',
  edicion_cerrada: 'La edición está cerrada',
};

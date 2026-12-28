import { z } from 'zod';
import type { Crono } from './crono.ts';
import { categoria, dorsal, nombre, tiempoMs } from './validacion.ts';

const uuid = z.uuid();
const instante = z.iso.datetime();
const participante = z.object({ participanteId: uuid, dorsal, nombre, categoria });

const base = { id: uuid, dispositivoId: uuid, hechoEn: instante };

export const esquemaCambio = z.discriminatedUnion('tipo', [
  z.object({ ...base, tipo: z.literal('participante.crear'), datos: participante }),
  z.object({ ...base, tipo: z.literal('participante.editar'), datos: participante }),
  z.object({ ...base, tipo: z.literal('participante.borrar'), datos: z.object({ participanteId: uuid }) }),
  z.object({
    ...base,
    tipo: z.literal('crono.iniciar'),
    datos: z.object({ cronoId: uuid, iniciadoEn: instante, acumuladoMs: tiempoMs }),
  }),
  z.object({
    ...base,
    tipo: z.literal('crono.pausar'),
    datos: z.object({ cronoId: uuid, acumuladoMs: tiempoMs }),
  }),
  z.object({ ...base, tipo: z.literal('crono.reiniciar'), datos: z.object({}) }),
  z.object({
    ...base,
    tipo: z.literal('llegada.registrar'),
    datos: z.object({
      llegadaId: uuid,
      participanteId: uuid.nullable(),
      dorsal,
      cronoId: uuid.nullable(),
      tiempoMs,
    }),
  }),
  z.object({ ...base, tipo: z.literal('llegada.borrar'), datos: z.object({ llegadaId: uuid }) }),
]);

export const esquemaEnvio = z.object({ cambios: z.array(esquemaCambio).min(1).max(200) });

export const esquemaResolucion = z.discriminatedUnion('opcion', [
  z.object({ opcion: z.literal('descartar') }),
  z.object({ opcion: z.literal('cambiar_dorsal'), dorsal }),
  z.object({ opcion: z.literal('asignar_dorsal'), dorsal }),
  z.object({ opcion: z.literal('usar_este_tiempo') }),
  z.object({ opcion: z.literal('recalcular') }),
  z.object({ opcion: z.literal('usar_este_inicio') }),
  z.object({ opcion: z.literal('reintentar') }),
]);

export type Cambio = z.infer<typeof esquemaCambio>;
export type Resolucion = z.infer<typeof esquemaResolucion>;

export type Motivo =
  | 'dorsal_duplicado'
  | 'participante_no_existe'
  | 'dorsal_desconocido'
  | 'llegada_duplicada'
  | 'crono_ya_en_marcha'
  | 'crono_distinto'
  | 'edicion_cerrada';

export type Categoria = z.infer<typeof categoria>;
export type Participante = { id: string; dorsal: number; nombre: string; categoria: Categoria };
export type Llegada = { id: string; participanteId: string; tiempoMs: number; registradaEn: string };
export type Edicion = {
  id: string;
  anio: number;
  fecha: string;
  estado: 'abierta' | 'cerrada';
  version: number;
  crono: Crono;
};
export type EstadoCarrera = { edicion: Edicion; participantes: Participante[]; llegadas: Llegada[] };
export type Conflicto = { cambio: Cambio; motivo: Motivo };

/** Lo que devuelve el servidor en cada sincronización. */
export type EstadoServidor = EstadoCarrera & { conflictos: Conflicto[]; ahora: string };
export type ResultadoCambio = {
  id: string;
  estado: 'aplicado' | 'conflicto' | 'descartado';
  motivo: Motivo | null;
};

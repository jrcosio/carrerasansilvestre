import type { EstadoServidor } from '@ssp/shared/cambios';
import { CRONO_DETENIDO, type Crono } from '@ssp/shared/crono';
import { Almacen } from '../src/datos/almacen.ts';

export const EDICION = '10000000-0000-4000-8000-000000000001';
export const ANA = {
  id: '20000000-0000-4000-8000-000000000001',
  dorsal: 1,
  nombre: 'Ana',
  categoria: 'F' as const,
};

export function estadoServidor(
  parcial: Partial<EstadoServidor> & { crono?: Crono; version?: number; estado?: 'abierta' | 'cerrada' } = {},
): EstadoServidor {
  return {
    edicion: {
      id: EDICION,
      anio: 2026,
      fecha: '2026-12-31',
      estado: parcial.estado ?? 'abierta',
      version: parcial.version ?? 1,
      crono: parcial.crono ?? CRONO_DETENIDO,
    },
    participantes: parcial.participantes ?? [ANA],
    llegadas: parcial.llegadas ?? [],
    conflictos: parcial.conflictos ?? [],
    ahora: '2026-12-31T17:00:00.000Z',
  };
}

export async function almacenCon(
  estado: EstadoServidor = estadoServidor(),
  nombre: string = crypto.randomUUID(),
) {
  const almacen = new Almacen(nombre);
  await almacen.guardarEstado(estado);
  return almacen;
}

export const inscribir = (dorsal: number, nombre = `Atleta ${dorsal}`) => ({
  tipo: 'participante.crear' as const,
  datos: { participanteId: crypto.randomUUID(), dorsal, nombre, categoria: 'M' as const },
});

export const llega = (dorsal: number, participanteId: string | null, tiempoMs = 1000) => ({
  tipo: 'llegada.registrar' as const,
  datos: { llegadaId: crypto.randomUUID(), participanteId, dorsal, cronoId: null, tiempoMs },
});

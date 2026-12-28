import type { Edicion } from '@ssp/shared/cambios';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSyncExternalStore } from 'react';
import { type Accion, Almacen, type ResultadoAccion } from './almacen.ts';
import { api } from './api.ts';
import { crearReloj } from './reloj.ts';
import { crearSincronizador } from './sincronizacion.ts';

export const almacen = new Almacen();
export const reloj = crearReloj();
export const sincronizador = crearSincronizador({ almacen, api, reloj });

/** Recupera la última corrección del reloj, para que el crono sea exacto aunque se abra sin conexión. */
export async function prepararDispositivo() {
  const guardada = await almacen.leerAjuste('reloj');
  if (guardada) reloj.restaurar(guardada);
}

export async function elegirEdicion(id: string) {
  sincronizador.elegir(id);
  await almacen.guardarAjuste('edicionId', id);
}

export async function hacer(
  edicionId: string,
  accion: Accion,
  opciones: { hechoEn?: string; forzar?: boolean } = {},
): Promise<ResultadoAccion> {
  const { hechoEn = new Date(reloj.ahora()).toISOString(), forzar = false } = opciones;
  const r = await almacen.hacerCambio(edicionId, accion, { hechoEn, forzar });
  if (r.hecho) void sincronizador.sincronizar();
  return r;
}

export async function actualizarEdiciones(): Promise<Edicion[]> {
  const ediciones = await api.ediciones();
  await almacen.guardarAjuste('ediciones', ediciones);
  return ediciones;
}

/**
 * Continúa con la edición elegida en este dispositivo o, si no hay, con la abierta más reciente. Con la red
 * en duda no espera al servidor: usa la lista guardada y la pone al día por detrás.
 */
export async function seleccionarEdicion({ esperarRed }: { esperarRed: boolean }): Promise<boolean> {
  const alDia = actualizarEdiciones().catch(() => null);
  const ediciones = (esperarRed && (await alDia)) || ((await almacen.leerAjuste('ediciones')) ?? []);
  const elegida = await almacen.leerAjuste('edicionId');
  const edicion =
    ediciones.find((e) => e.id === elegida) ?? ediciones.find((e) => e.estado === 'abierta') ?? ediciones[0];
  if (edicion) await elegirEdicion(edicion.id);
  else sincronizador.elegir(null);
  return edicion !== undefined;
}

export const useVista = (edicionId: string | null) =>
  useLiveQuery(() => (edicionId ? almacen.ver(edicionId) : null), [edicionId]);

export const useEdicionId = () => useLiveQuery(async () => (await almacen.leerAjuste('edicionId')) ?? null);

export const useEdiciones = () => useLiveQuery(async () => (await almacen.leerAjuste('ediciones')) ?? []);

export const useSituacion = () => useSyncExternalStore(sincronizador.escuchar, sincronizador.situacion);

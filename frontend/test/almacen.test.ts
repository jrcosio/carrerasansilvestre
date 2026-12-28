import { expect, it } from 'vitest';
import { Almacen } from '../src/datos/almacen.ts';
import { ANA, almacenCon, EDICION, estadoServidor, inscribir, llega } from './ayuda.ts';

const HORA = '2026-12-31T17:30:00.000Z';

it('guarda el cambio antes de confirmarlo y lo muestra encima del estado del servidor', async () => {
  const almacen = await almacenCon();
  expect(await almacen.hacerCambio(EDICION, inscribir(2, 'Luis'), { hechoEn: HORA })).toEqual({
    hecho: true,
  });
  const vista = await almacen.ver(EDICION);
  expect(vista?.participantes.map((p) => p.dorsal)).toEqual([1, 2]);
  expect(vista?.pendientes).toBe(1);
});

it('conserva los cambios al volver a abrir la aplicación', async () => {
  const nombre = crypto.randomUUID();
  const antes = await almacenCon(estadoServidor(), nombre);
  await antes.hacerCambio(EDICION, inscribir(2), { hechoEn: HORA });
  antes.close();
  const vista = await new Almacen(nombre).ver(EDICION);
  expect(vista?.participantes).toHaveLength(2);
  expect(vista?.pendientes).toBe(1);
});

it('no guarda lo que incumple las reglas', async () => {
  const almacen = await almacenCon();
  const r = await almacen.hacerCambio(EDICION, inscribir(1), { hechoEn: HORA });
  expect(r).toEqual({ hecho: false, motivo: 'dorsal_duplicado' });
  expect((await almacen.ver(EDICION))?.pendientes).toBe(0);
});

it('dos pulsaciones simultáneas cuentan como una llegada', async () => {
  const almacen = await almacenCon();
  const r = await Promise.all([
    almacen.hacerCambio(EDICION, llega(1, ANA.id), { hechoEn: HORA }),
    almacen.hacerCambio(EDICION, llega(1, ANA.id), { hechoEn: HORA }),
  ]);
  expect(r.filter((x) => x.hecho)).toHaveLength(1);
  expect((await almacen.ver(EDICION))?.llegadas).toHaveLength(1);
});

it('puede guardar el tiempo de un dorsal desconocido y lo muestra aparte', async () => {
  const almacen = await almacenCon();
  const cambio = llega(50, null, 4321);
  expect(await almacen.hacerCambio(EDICION, cambio, { hechoEn: HORA })).toEqual({
    hecho: false,
    motivo: 'dorsal_desconocido',
  });
  await almacen.hacerCambio(EDICION, cambio, { hechoEn: HORA, forzar: true });
  let vista = await almacen.ver(EDICION);
  expect(vista?.sinIdentificar).toMatchObject([{ dorsal: 50, tiempoMs: 4321 }]);
  expect(vista?.llegadas).toEqual([]);

  await almacen.hacerCambio(EDICION, inscribir(50), { hechoEn: HORA });
  vista = await almacen.ver(EDICION);
  expect(vista?.sinIdentificar).toEqual([]);
  expect(vista?.llegadas).toMatchObject([{ tiempoMs: 4321 }]);
});

it('identifica siempre el mismo dispositivo', async () => {
  const almacen = await almacenCon();
  await almacen.hacerCambio(EDICION, inscribir(2), { hechoEn: HORA });
  await almacen.hacerCambio(EDICION, inscribir(3), { hechoEn: HORA });
  const [a, b] = await almacen.pendientes();
  expect(a?.cambio.dispositivoId).toBe(b?.cambio.dispositivoId);
  expect(a?.cambio.id).not.toBe(b?.cambio.id);
});

it('borrar los datos del dispositivo no deja rastro', async () => {
  const almacen = await almacenCon();
  await almacen.hacerCambio(EDICION, inscribir(2), { hechoEn: HORA });
  await almacen.vaciar();
  expect(await almacen.ver(EDICION)).toBeNull();
  expect(await almacen.pendientes()).toEqual([]);
});

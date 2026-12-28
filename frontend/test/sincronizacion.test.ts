import type { Cambio, EstadoServidor } from '@ssp/shared/cambios';
import { beforeEach, expect, it } from 'vitest';
import type { Almacen } from '../src/datos/almacen.ts';
import { type Api, ErrorApi, SinConexion } from '../src/datos/api.ts';
import { crearReloj } from '../src/datos/reloj.ts';
import { crearSincronizador } from '../src/datos/sincronizacion.ts';
import { almacenCon, EDICION, estadoServidor, inscribir } from './ayuda.ts';

const HORA = '2026-12-31T17:30:00.000Z';

/** Servidor mínimo en memoria: recuerda los cambios por identificador, como el real. */
class ServidorFalso {
  recibidos: Cambio[] = [];
  envios = 0;
  version = 1;
  fallo: Error | null = null;
  perderRespuesta = false;
  alPedirEstado: (() => Promise<void>) | null = null;

  estado(): EstadoServidor {
    const participantes = this.recibidos.flatMap((c) =>
      c.tipo === 'participante.crear'
        ? [
            {
              id: c.datos.participanteId,
              dorsal: c.datos.dorsal,
              nombre: c.datos.nombre,
              categoria: c.datos.categoria,
            },
          ]
        : [],
    );
    return estadoServidor({ participantes, version: this.version });
  }

  api = {
    hora: async () => {
      if (this.fallo) throw this.fallo;
      return { ahora: HORA };
    },
    estado: async () => {
      if (this.fallo) throw this.fallo;
      const e = this.estado();
      await this.alPedirEstado?.();
      return e;
    },
    enviar: async (_id: string, cambios: Cambio[]) => {
      if (this.fallo) throw this.fallo;
      this.envios++;
      for (const c of cambios) {
        if (this.recibidos.some((r) => r.id === c.id)) continue;
        this.recibidos.push(c);
        this.version++;
      }
      if (this.perderRespuesta) {
        this.perderRespuesta = false;
        throw new SinConexion();
      }
      return { ...this.estado(), resultados: [] };
    },
  } as unknown as Api;
}

let servidor: ServidorFalso;
let almacen: Almacen;
let sincronizador: ReturnType<typeof crearSincronizador>;
const dorsales = () => servidor.recibidos.map((c) => ('dorsal' in c.datos ? c.datos.dorsal : null));
const meter = (...n: number[]) =>
  n.reduce(
    (p, dorsal) => p.then(() => almacen.hacerCambio(EDICION, inscribir(dorsal), { hechoEn: HORA })),
    Promise.resolve() as Promise<unknown>,
  );

beforeEach(async () => {
  servidor = new ServidorFalso();
  almacen = await almacenCon(estadoServidor({ participantes: [] }));
  sincronizador = crearSincronizador({ almacen, api: servidor.api, reloj: crearReloj() });
  sincronizador.elegir(EDICION);
});

it('envía los cambios en orden y deja el dispositivo al día', async () => {
  await meter(3, 1, 2);
  await sincronizador.sincronizar();
  expect(dorsales()).toEqual([3, 1, 2]);
  const vista = await almacen.ver(EDICION);
  expect(vista?.pendientes).toBe(0);
  expect(vista?.participantes).toHaveLength(3);
  expect(sincronizador.situacion().red).toBe('conectado');
});

it('sin conexión conserva todo y lo envía al volver', async () => {
  servidor.fallo = new SinConexion();
  await meter(1, 2);
  await sincronizador.sincronizar();
  expect(sincronizador.situacion().red).toBe('sin_conexion');
  expect((await almacen.ver(EDICION))?.pendientes).toBe(2);
  servidor.fallo = null;
  await sincronizador.sincronizar();
  expect(dorsales()).toEqual([1, 2]);
  expect((await almacen.ver(EDICION))?.pendientes).toBe(0);
});

it('si se pierde la respuesta, reenviar no duplica', async () => {
  await meter(1);
  servidor.perderRespuesta = true;
  await sincronizador.sincronizar();
  expect((await almacen.ver(EDICION))?.pendientes).toBe(1);
  await sincronizador.sincronizar();
  expect(servidor.envios).toBe(2);
  expect(dorsales()).toEqual([1]);
  expect((await almacen.ver(EDICION))?.participantes).toHaveLength(1);
});

it('con la sesión caducada pide entrar y no pierde nada', async () => {
  await meter(1);
  servidor.fallo = new ErrorApi(401, 'sin_sesion', '');
  await sincronizador.sincronizar();
  expect(sincronizador.situacion().red).toBe('sesion_caducada');
  expect((await almacen.ver(EDICION))?.pendientes).toBe(1);
  servidor.fallo = null;
  await sincronizador.sincronizar();
  expect(dorsales()).toEqual([1]);
});

it('si el servidor rechaza un envío, avisa y lo conserva', async () => {
  await meter(1);
  servidor.fallo = new ErrorApi(400, 'datos_no_validos', 'Los datos enviados no son válidos');
  await sincronizador.sincronizar();
  expect(sincronizador.situacion()).toMatchObject({
    red: 'error',
    mensaje: 'Los datos enviados no son válidos',
  });
  expect((await almacen.ver(EDICION))?.pendientes).toBe(1);
});

it('envía en lotes de 200 como máximo', async () => {
  await meter(...Array.from({ length: 205 }, (_, i) => i));
  await sincronizador.sincronizar();
  expect(servidor.envios).toBe(2);
  expect(servidor.recibidos).toHaveLength(205);
});

it('no envía dos veces a la vez, pero incluye lo que llega mientras tanto', async () => {
  await meter(1);
  const primera = sincronizador.sincronizar();
  await meter(2);
  await Promise.all([primera, sincronizador.sincronizar(), sincronizador.sincronizar()]);
  expect(dorsales()).toEqual([1, 2]);
  expect((await almacen.ver(EDICION))?.pendientes).toBe(0);
});

it('una respuesta atrasada no pisa datos más nuevos', async () => {
  servidor.alPedirEstado = async () => {
    await almacen.guardarEstado(estadoServidor({ version: 9 }));
  };
  await sincronizador.sincronizar();
  expect((await almacen.ver(EDICION))?.edicion.version).toBe(9);
});

it('acepta una versión anterior si se ha restaurado una copia en el servidor', async () => {
  await almacen.guardarEstado(estadoServidor({ version: 50 }));
  await sincronizador.sincronizar();
  expect((await almacen.ver(EDICION))?.edicion.version).toBe(1);
});

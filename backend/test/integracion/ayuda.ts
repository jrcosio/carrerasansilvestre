import { randomUUID } from 'node:crypto';
import type { Cambio, EstadoServidor, ResultadoCambio } from '@ssp/shared/cambios';
import pg from 'pg';
import { afterAll, beforeAll, inject } from 'vitest';
import { crearApp } from '../../src/app.ts';
import { type BaseDatos, conectar } from '../../src/bd/conexion.ts';
import { asegurarAdministrador } from '../../src/servicios/acceso.ts';

export const CONTRASENA = 'nieve-en-la-braña';
export const DIA = 24 * 60 * 60 * 1000;

type App = Awaited<ReturnType<typeof crearApp>>;
type Metodo = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** Servidor con base de datos propia y reloj controlado, para que los ficheros corran en paralelo. */
export function servidorDePrueba() {
  const s = {
    app: undefined as unknown as App,
    bd: undefined as unknown as BaseDatos,
    ahora: new Date('2026-12-31T17:00:00.000Z'),
    cookie: '',

    async pedir(metodo: Metodo, url: string, cuerpo?: unknown, extra: Record<string, string> = {}) {
      return s.app.inject({
        method: metodo,
        url,
        headers: {
          host: 'carrera.test',
          origin: 'http://carrera.test',
          ...(s.cookie ? { cookie: s.cookie } : {}),
          ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }),
          ...extra,
        },
        ...(cuerpo === undefined ? {} : { payload: JSON.stringify(cuerpo) }),
      });
    },

    async entrar(contrasena = CONTRASENA, extra: Record<string, string> = {}) {
      const r = await s.pedir('POST', '/api/sesion', { usuario: 'admin', contrasena }, extra);
      const cabecera = r.headers['set-cookie'];
      const cookie = String(Array.isArray(cabecera) ? cabecera[0] : (cabecera ?? '')).split(';')[0] ?? '';
      return { codigo: r.statusCode, cookie, respuesta: r };
    },

    async crearEdicion(anio: number): Promise<string> {
      const r = await s.pedir('POST', '/api/gestion/ediciones', { anio, fecha: `${anio}-12-31` });
      if (r.statusCode !== 201) throw new Error(r.body);
      return r.json().id;
    },

    async enviar(edicionId: string, ...cambios: Cambio[]) {
      const r = await s.pedir('POST', `/api/gestion/ediciones/${edicionId}/cambios`, { cambios });
      if (r.statusCode !== 200) throw new Error(r.body);
      return r.json() as EstadoServidor & { resultados: ResultadoCambio[] };
    },

    async estado(edicionId: string): Promise<EstadoServidor> {
      return (await s.pedir('GET', `/api/gestion/ediciones/${edicionId}`)).json();
    },
  };

  let cerrarBd: () => Promise<void>;

  beforeAll(async () => {
    const plantilla = inject('urlPostgres');
    const nombre = `prueba_${randomUUID().replaceAll('-', '')}`;
    const admin = new pg.Client({ connectionString: plantilla.replace(/\/plantilla$/, '/postgres') });
    await admin.connect();
    await admin.query(`create database ${nombre} template plantilla`);
    await admin.end();
    const conexion = conectar(plantilla.replace(/\/plantilla$/, `/${nombre}`));
    s.bd = conexion.bd;
    cerrarBd = conexion.cerrar;
    await asegurarAdministrador(s.bd, { usuario: 'admin', contrasenaInicial: CONTRASENA });
    s.app = await crearApp({
      bd: s.bd,
      config: { entorno: 'prueba', proxies: 'loopback', dirWeb: null },
      ahora: () => s.ahora,
    });
    s.cookie = (await s.entrar()).cookie;
  });

  afterAll(async () => {
    await s.app?.close();
    await cerrarBd?.();
  });

  return s;
}

const D1 = '00000000-0000-4000-8000-000000000001';

/** Construye un cambio con valores por defecto válidos. */
export function cambio<T extends Cambio['tipo']>(
  tipo: T,
  datos: Extract<Cambio, { tipo: T }>['datos'],
  extra: Partial<Pick<Cambio, 'id' | 'dispositivoId' | 'hechoEn'>> = {},
): Cambio {
  return {
    id: randomUUID(),
    dispositivoId: D1,
    hechoEn: '2026-12-31T17:30:00.000Z',
    tipo,
    datos,
    ...extra,
  } as Cambio;
}

export const atleta = (dorsal: number, nombre = `Atleta ${dorsal}`, categoria: 'M' | 'F' = 'M') => ({
  participanteId: randomUUID(),
  dorsal,
  nombre,
  categoria,
});

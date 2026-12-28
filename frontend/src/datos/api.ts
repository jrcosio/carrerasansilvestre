import type { Cambio, Edicion, EstadoServidor, Resolucion, ResultadoCambio } from '@ssp/shared/cambios';
import type { FilaLlegada } from '@ssp/shared/clasificacion';

/** El servidor ha respondido con un error que se puede mostrar. */
export class ErrorApi extends Error {
  readonly http: number;
  readonly codigo: string;
  readonly campo: string | undefined;
  constructor(http: number, codigo: string, mensaje: string, campo?: string) {
    super(mensaje);
    this.http = http;
    this.codigo = codigo;
    this.campo = campo;
  }
}

/** No se ha podido hablar con el servidor. */
export class SinConexion extends Error {
  constructor() {
    super('No hay conexión con el servidor');
  }
}

const ESPERA_MS = 10_000;

async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  let respuesta: Response;
  let texto: string;
  try {
    respuesta = await fetch(ruta, {
      method: metodo,
      signal: AbortSignal.timeout(ESPERA_MS),
      ...(cuerpo === undefined
        ? {}
        : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }),
    });
    texto = await respuesta.text();
  } catch {
    throw new SinConexion();
  }
  if (respuesta.status === 204) return undefined as T;

  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    // Un proxy sin servidor detrás o el portal de una wifi responden con una página, no con JSON.
    throw new SinConexion();
  }
  if (respuesta.ok) return datos as T;
  const error = (datos as { error?: { codigo: string; mensaje: string; campo?: string } }).error;
  if (!error) throw new SinConexion();
  throw new ErrorApi(respuesta.status, error.codigo, error.mensaje, error.campo);
}

export type EdicionPublica = Pick<Edicion, 'anio' | 'fecha' | 'estado'>;
export type ClasificacionPublica = EdicionPublica & { llegadas: FilaLlegada[] };

export const api = {
  sesion: () => pedir<{ usuario: string }>('GET', '/api/sesion'),
  entrar: (usuario: string, contrasena: string) =>
    pedir<void>('POST', '/api/sesion', { usuario, contrasena }),
  salir: () => pedir<void>('DELETE', '/api/sesion'),
  cambiarContrasena: (actual: string, nueva: string) =>
    pedir<void>('PUT', '/api/gestion/contrasena', { actual, nueva }),

  ediciones: () => pedir<Edicion[]>('GET', '/api/gestion/ediciones'),
  crearEdicion: (anio: number, fecha: string) =>
    pedir<Edicion>('POST', '/api/gestion/ediciones', { anio, fecha }),
  cambiarEstado: (id: string, estado: Edicion['estado']) =>
    pedir<Edicion>('PUT', `/api/gestion/ediciones/${id}/estado`, { estado }),

  hora: () => pedir<{ ahora: string }>('GET', '/api/gestion/hora'),
  estado: (id: string) => pedir<EstadoServidor>('GET', `/api/gestion/ediciones/${id}`),
  enviar: (id: string, cambios: Cambio[]) =>
    pedir<EstadoServidor & { resultados: ResultadoCambio[] }>(
      'POST',
      `/api/gestion/ediciones/${id}/cambios`,
      {
        cambios,
      },
    ),
  resolver: (cambioId: string, resolucion: Resolucion) =>
    pedir<EstadoServidor>('POST', `/api/gestion/conflictos/${cambioId}/resolucion`, resolucion),

  aniosPublicos: () => pedir<EdicionPublica[]>('GET', '/api/publico/ediciones'),
  clasificacion: (anio: number) =>
    pedir<ClasificacionPublica>('GET', `/api/publico/ediciones/${anio}/clasificacion`),
};

export type Api = typeof api;

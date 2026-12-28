import type { Almacen } from './almacen.ts';
import { type Api, ErrorApi, SinConexion } from './api.ts';
import type { Reloj } from './reloj.ts';

export type Red = 'conectando' | 'conectado' | 'sin_conexion' | 'sesion_caducada' | 'error';
export type Situacion = { red: Red; mensaje: string | null };

const LOTE = 200;
const CADA_MS = 5000;
const REINTENTO_MS = 3000;
const MEDIR_RELOJ_CADA_MS = 30_000;

type Opciones = { almacen: Almacen; api: Api; reloj: Reloj };

/**
 * Envía los cambios pendientes y trae los de otros dispositivos. No decide nada sobre los datos: si algo
 * falla, los cambios siguen en el almacén y se vuelve a intentar.
 */
export function crearSincronizador({ almacen, api, reloj }: Opciones) {
  let edicionId: string | null = null;
  let situacion: Situacion = { red: 'conectando', mensaje: null };
  let enCurso: Promise<void> | null = null;
  let repetir = false;
  let relojMedidoEn = Number.NEGATIVE_INFINITY;
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  let activo = false;
  const oyentes = new Set<() => void>();

  function anotar(red: Red, mensaje: string | null = null) {
    if (situacion.red === red && situacion.mensaje === mensaje) return;
    situacion = { red, mensaje };
    for (const avisar of oyentes) avisar();
  }

  async function medirReloj() {
    if (performance.now() - relojMedidoEn < MEDIR_RELOJ_CADA_MS) return;
    const envio = Date.now();
    const { ahora } = await api.hora();
    reloj.anotar({ envio, recepcion: Date.now(), servidor: Date.parse(ahora) });
    relojMedidoEn = performance.now();
    await almacen.guardarAjuste('reloj', reloj.correccion());
  }

  async function enviarPendientes(): Promise<Set<string>> {
    const actualizadas = new Set<string>();
    for (;;) {
      const [primero, ...resto] = await almacen.pendientes();
      if (!primero) return actualizadas;
      const lote = [primero, ...resto.filter((p) => p.edicionId === primero.edicionId)].slice(0, LOTE);
      const estado = await api.enviar(
        primero.edicionId,
        lote.map((p) => p.cambio),
      );
      await almacen.recibir(
        estado,
        lote.map((p) => p.orden),
      );
      actualizadas.add(primero.edicionId);
    }
  }

  async function traer(id: string) {
    const version = async () => (await almacen.estados.get(id))?.datos.edicion.version;
    const antes = await version();
    const estado = await api.estado(id);
    // Si otra pestaña guardó algo más nuevo mientras tanto, esta respuesta ya no sirve. Si no, se acepta
    // aunque la versión sea menor: ocurre al restaurar una copia de seguridad.
    const ahora = await version();
    if (ahora !== antes && ahora !== undefined && ahora > estado.edicion.version) return;
    await almacen.guardarEstado(estado);
  }

  async function unaVuelta() {
    try {
      await medirReloj();
      const actualizadas = await enviarPendientes();
      if (edicionId && !actualizadas.has(edicionId)) await traer(edicionId);
      anotar('conectado');
    } catch (e) {
      if (e instanceof SinConexion) anotar('sin_conexion');
      else if (e instanceof ErrorApi && e.http === 401) anotar('sesion_caducada');
      else anotar('error', e instanceof Error ? e.message : 'Error desconocido');
    }
  }

  async function sincronizar(): Promise<void> {
    if (enCurso) {
      repetir = true;
      return enCurso;
    }
    enCurso = (async () => {
      do {
        repetir = false;
        await unaVuelta();
      } while (repetir && situacion.red === 'conectado');
    })();
    try {
      await enCurso;
    } finally {
      enCurso = null;
      programar();
    }
  }

  function programar() {
    clearTimeout(temporizador);
    if (!activo) return;
    temporizador = setTimeout(sincronizar, situacion.red === 'conectado' ? CADA_MS : REINTENTO_MS);
  }

  const alVolver = () => void sincronizar();
  const alCaer = () => anotar('sin_conexion');

  return {
    sincronizar,
    situacion: () => situacion,
    escuchar(avisar: () => void) {
      oyentes.add(avisar);
      return () => void oyentes.delete(avisar);
    },
    elegir(id: string | null) {
      edicionId = id;
    },
    iniciar() {
      if (activo) return;
      activo = true;
      window.addEventListener('online', alVolver);
      window.addEventListener('offline', alCaer);
      void sincronizar();
    },
    detener() {
      activo = false;
      clearTimeout(temporizador);
      window.removeEventListener('online', alVolver);
      window.removeEventListener('offline', alCaer);
      anotar('conectando');
    },
  };
}

export type Sincronizador = ReturnType<typeof crearSincronizador>;

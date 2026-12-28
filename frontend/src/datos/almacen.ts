import { aplicarCambio } from '@ssp/shared/aplicar';
import type { Cambio, Conflicto, Edicion, EstadoCarrera, EstadoServidor, Motivo } from '@ssp/shared/cambios';
import { Dexie, type EntityTable } from 'dexie';

/** Lo que decide quien usa la aplicación; el identificador y el dispositivo se añaden al guardar. */
export type Accion = Cambio extends infer C ? (C extends Cambio ? Pick<C, 'tipo' | 'datos'> : never) : never;

type Pendiente = { orden: number; edicionId: string; cambio: Cambio };
type Ajustes = {
  dispositivoId: string;
  edicionId: string;
  ediciones: Edicion[];
  reloj: { desfase: number; viaje: number };
  haEntrado: boolean;
};
type LlegadaRegistrada = Extract<Cambio, { tipo: 'llegada.registrar' }>;

/** Estado del servidor con los cambios pendientes ya aplicados: lo que se ve en pantalla. */
export type Vista = EstadoCarrera & {
  conflictos: Conflicto[];
  pendientes: number;
  /** Tiempos guardados sin conexión que todavía no tienen atleta. */
  sinIdentificar: { cambioId: string; dorsal: number; tiempoMs: number }[];
};

export type ResultadoAccion = { hecho: true } | { hecho: false; motivo: Motivo };

export class Almacen extends Dexie {
  declare estados: EntityTable<{ id: string; datos: EstadoServidor }, 'id'>;
  declare cambios: EntityTable<Pendiente, 'orden'>;
  declare ajustes: EntityTable<{ clave: string; valor: unknown }, 'clave'>;

  constructor(nombre = 'san-silvestre-purriega') {
    super(nombre);
    this.version(1).stores({ estados: 'id', cambios: '++orden, edicionId', ajustes: 'clave' });
  }

  async leerAjuste<C extends keyof Ajustes>(clave: C): Promise<Ajustes[C] | undefined> {
    return (await this.ajustes.get(clave))?.valor as Ajustes[C] | undefined;
  }

  async guardarAjuste<C extends keyof Ajustes>(clave: C, valor: Ajustes[C]) {
    await this.ajustes.put({ clave, valor });
  }

  async guardarEstado(datos: EstadoServidor) {
    await this.estados.put({ id: datos.edicion.id, datos });
  }

  pendientes() {
    return this.cambios.orderBy('orden').toArray();
  }

  async ver(edicionId: string): Promise<Vista | null> {
    return this.transaction('r', this.estados, this.cambios, () => this.componer(edicionId));
  }

  /**
   * Comprueba las reglas y guarda el cambio en una sola transacción. Cuando la promesa termina, el dato ya
   * está en el dispositivo aunque se cierre el navegador.
   */
  async hacerCambio(
    edicionId: string,
    accion: Accion,
    { hechoEn, forzar = false }: { hechoEn: string; forzar?: boolean },
  ): Promise<ResultadoAccion> {
    return this.transaction('rw', this.estados, this.cambios, this.ajustes, async () => {
      const vista = await this.componer(edicionId);
      if (!vista) throw new Error('La edición todavía no está en este dispositivo');
      const cambio = {
        id: crypto.randomUUID(),
        dispositivoId: await this.dispositivo(),
        hechoEn,
        ...accion,
      } as Cambio;
      const r = aplicarCambio(vista, cambio);
      if (!r.aplicado && !forzar) return { hecho: false, motivo: r.motivo };
      await this.cambios.add({ edicionId, cambio });
      return { hecho: true };
    });
  }

  /** Sustituye el estado y retira los cambios que el servidor ya tiene, todo a la vez para no parpadear. */
  async recibir(datos: EstadoServidor, enviados: number[]) {
    await this.transaction('rw', this.estados, this.cambios, async () => {
      await this.guardarEstado(datos);
      await this.cambios.bulkDelete(enviados);
    });
  }

  async vaciar() {
    await this.transaction('rw', this.estados, this.cambios, this.ajustes, async () => {
      await Promise.all([this.estados.clear(), this.cambios.clear(), this.ajustes.clear()]);
    });
  }

  private async componer(edicionId: string): Promise<Vista | null> {
    const guardado = await this.estados.get(edicionId);
    if (!guardado) return null;
    const { conflictos } = guardado.datos;
    const pendientes = await this.cambios.where({ edicionId }).sortBy('orden');

    let estado: EstadoCarrera = guardado.datos;
    let sueltas: LlegadaRegistrada[] = [];
    for (const { cambio } of pendientes) {
      const r = aplicarCambio(estado, cambio);
      if (r.aplicado) estado = r.estado;
      else if (cambio.tipo === 'llegada.registrar') sueltas.push(cambio);
      // Una inscripción posterior puede ser la que faltaba, igual que hace el servidor.
      sueltas = sueltas.filter((s) => {
        const intento = aplicarCambio(estado, s);
        if (intento.aplicado) estado = intento.estado;
        return !intento.aplicado;
      });
    }
    return {
      edicion: estado.edicion,
      participantes: estado.participantes,
      llegadas: estado.llegadas,
      conflictos,
      pendientes: pendientes.length,
      sinIdentificar: sueltas.map((s) => ({
        cambioId: s.id,
        dorsal: s.datos.dorsal,
        tiempoMs: s.datos.tiempoMs,
      })),
    };
  }

  private async dispositivo(): Promise<string> {
    const actual = await this.leerAjuste('dispositivoId');
    if (actual) return actual;
    const nuevo = crypto.randomUUID();
    await this.guardarAjuste('dispositivoId', nuevo);
    return nuevo;
  }
}

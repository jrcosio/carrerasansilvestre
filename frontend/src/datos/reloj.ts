export type Correccion = { desfase: number; viaje: number };

const MUESTRAS = 5;
const TOLERANCIA_MS = 50;

/**
 * Hora del servidor estimada por el dispositivo. Cada medida tiene un error máximo de la mitad del viaje de
 * ida y vuelta, así que se usa la más rápida de las últimas.
 */
export function crearReloj(local: () => number = Date.now, inicial?: Correccion) {
  let muestras: Correccion[] = inicial ? [inicial] : [];
  let mejor: Correccion = inicial ?? { desfase: 0, viaje: Number.POSITIVE_INFINITY };

  return {
    ahora: () => local() + mejor.desfase,
    correccion: () => mejor,

    restaurar(c: Correccion) {
      if (muestras.length > 0) return;
      muestras = [c];
      mejor = c;
    },

    anotar({ envio, recepcion, servidor }: { envio: number; recepcion: number; servidor: number }) {
      const viaje = recepcion - envio;
      if (viaje < 0) return;
      const nueva = { desfase: servidor + viaje / 2 - recepcion, viaje };
      // Si dos medidas no pueden ser ciertas a la vez, es que han cambiado la hora del dispositivo.
      const compatible = (m: Correccion) =>
        Math.abs(m.desfase - nueva.desfase) <= (m.viaje + nueva.viaje) / 2 + TOLERANCIA_MS;
      muestras = [...muestras.filter(compatible), nueva].slice(-MUESTRAS);
      mejor = muestras.reduce((a, b) => (b.viaje < a.viaje ? b : a));
    },
  };
}

export type Reloj = ReturnType<typeof crearReloj>;

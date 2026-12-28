import { tiempoCrono } from '@ssp/shared/crono';
import { formatearTiempo } from '@ssp/shared/tiempo';
import { formatearDorsal, leerDorsal } from '@ssp/shared/validacion';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { Vista } from '../datos/almacen.ts';
import { almacen, hacer, reloj, sincronizador } from '../datos/gestion.ts';
import { avisar, avisarError } from '../diseno/avisos.tsx';
import { Boton, Campo, Dorsal } from '../diseno/componentes.tsx';

type Toma = { llegadaId: string; dorsal: number; tiempoMs: number; hechoEn: string; cronoId: string | null };

const DOBLE_PULSACION_MS = 500;
const ESPERA_CONSULTA_MS = 3000;

export function RegistrarLlegada({ vista }: { vista: Vista }) {
  const campo = useRef<HTMLInputElement>(null);
  const ultima = useRef(Number.NEGATIVE_INFINITY);
  const [dudosas, setDudosas] = useState<Toma[]>([]);
  const { id: edicionId, crono } = vista.edicion;

  useEffect(() => campo.current?.focus({ preventScroll: true }), []);

  function registrar(e: FormEvent) {
    e.preventDefault();
    // Lo primero es tomar el tiempo: nada de lo que viene después puede retrasarlo.
    const ahora = reloj.ahora();
    const tiempoMs = tiempoCrono(crono, ahora);

    const entrada = campo.current as HTMLInputElement;
    entrada.focus();
    if (entrada.value.trim() === '') {
      if (performance.now() - ultima.current > DOBLE_PULSACION_MS) avisarError('Introduce un dorsal');
      return;
    }
    const dorsal = leerDorsal(entrada.value);
    if (dorsal === null) return avisarError('Dorsal inválido');
    entrada.value = '';
    ultima.current = performance.now();
    const toma = {
      llegadaId: crypto.randomUUID(),
      dorsal,
      tiempoMs,
      hechoEn: new Date(ahora).toISOString(),
      cronoId: crono.id,
    };
    guardar(toma).catch((fallo) => alFallar(fallo, toma));
  }

  /** El corredor ya ha cruzado la meta: si no se puede guardar, al menos que se pueda apuntar a mano. */
  function alFallar(fallo: unknown, { dorsal, tiempoMs }: Toma) {
    console.error(fallo);
    avisarError(
      `No se ha guardado. Apúntalo: dorsal ${formatearDorsal(dorsal)}, ${formatearTiempo(tiempoMs)}`,
    );
  }

  async function guardar(toma: Toma, { forzar = false, yaConsultado = false } = {}) {
    const { dorsal, tiempoMs, hechoEn, llegadaId, cronoId } = toma;
    const actual = await almacen.ver(edicionId);
    const p = actual?.participantes.find((x) => x.dorsal === dorsal);
    const datos = { llegadaId, participanteId: p?.id ?? null, dorsal, cronoId, tiempoMs };
    const r = await hacer(edicionId, { tipo: 'llegada.registrar', datos }, { hechoEn, forzar });

    if (r.hecho)
      return avisar(`${p?.nombre ?? `Dorsal ${formatearDorsal(dorsal)}`} - ${formatearTiempo(tiempoMs)}`);
    if (r.motivo === 'llegada_duplicada')
      return avisarError(`Dorsal ${formatearDorsal(dorsal)} ya registrado`);
    if (r.motivo !== 'dorsal_desconocido') return avisarError('No se ha podido registrar la llegada');

    // Puede que otro dispositivo acabe de inscribirlo: se consulta antes de decir que no existe.
    if (!yaConsultado) {
      const espera = new Promise((seguir) => setTimeout(seguir, ESPERA_CONSULTA_MS));
      await Promise.race([sincronizador.sincronizar(), espera]);
      return guardar(toma, { yaConsultado: true });
    }
    if (sincronizador.situacion().red === 'conectado')
      return avisarError(`Dorsal ${formatearDorsal(dorsal)} no existe`);
    setDudosas((d) => [...d, toma]);
  }

  const quitar = (toma: Toma) => setDudosas((d) => d.filter((x) => x !== toma));

  return (
    <>
      <form
        onSubmit={registrar}
        noValidate
        autoComplete="off"
        className="mt-6 grid grid-cols-[1fr_auto] items-end gap-3 border-t-2 border-escarcha pt-5"
      >
        <Campo
          ref={campo}
          id="llegada"
          etiqueta="Dorsal"
          inputMode="numeric"
          enterKeyHint="send"
          className="min-h-18 text-center font-titular text-4xl font-extrabold"
        />
        <Boton type="submit" variante="confirmar" className="min-h-18 px-5 text-xl sm:px-10">
          Registrar
        </Boton>
      </form>

      {/* No es un diálogo: mientras se decide, el siguiente corredor se puede registrar igual. */}
      {dudosas.map((toma) => (
        <div
          key={toma.llegadaId}
          role="alert"
          className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-bengala px-4 py-3"
        >
          <Dorsal numero={toma.dorsal} />
          <p className="min-w-48 flex-1 font-semibold">
            El dorsal {formatearDorsal(toma.dorsal)} no está en este dispositivo. Ha llegado en{' '}
            {formatearTiempo(toma.tiempoMs)}.
          </p>
          <Boton
            onClick={() => {
              quitar(toma);
              guardar(toma, { forzar: true }).catch((fallo) => alFallar(fallo, toma));
            }}
          >
            Guardar su tiempo
          </Boton>
          <Boton onClick={() => quitar(toma)}>No guardar</Boton>
        </div>
      ))}
    </>
  );
}

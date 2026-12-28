import type { Conflicto, Resolucion } from '@ssp/shared/cambios';
import { formatearTiempo } from '@ssp/shared/tiempo';
import { formatearDorsal, leerDorsal } from '@ssp/shared/validacion';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import type { Vista } from '../datos/almacen.ts';
import { api } from '../datos/api.ts';
import { almacen, sincronizador } from '../datos/gestion.ts';
import { horaLocal } from '../datos/textos.ts';
import { avisar, avisarError } from '../diseno/avisos.tsx';
import { Boton, Campo, Tarjeta, Vacio } from '../diseno/componentes.tsx';
import { confirmar } from '../diseno/dialogo.tsx';

export function Conflictos({ vista }: { vista: Vista }) {
  if (vista.conflictos.length === 0) {
    return (
      <Tarjeta titulo="Conflictos">
        <Vacio titulo="No hay conflictos">
          Aparecen aquí si dos dispositivos guardan datos que no pueden ser ciertos a la vez.
        </Vacio>
      </Tarjeta>
    );
  }
  return (
    <div className="grid gap-5">
      {vista.conflictos.map((c) => (
        <Caso key={c.cambio.id} conflicto={c} vista={vista} />
      ))}
    </div>
  );
}

function Caso({ conflicto, vista }: { conflicto: Conflicto; vista: Vista }) {
  const [ocupado, setOcupado] = useState(false);

  async function resolver(resolucion: Resolucion) {
    setOcupado(true);
    try {
      const estado = await api.resolver(conflicto.cambio.id, resolucion);
      await almacen.guardarEstado(estado);
      const sigue = estado.conflictos.some((c) => c.cambio.id === conflicto.cambio.id);
      avisar(sigue ? 'Queda otra cosa por decidir' : 'Resuelto');
      void sincronizador.sincronizar();
    } catch (e) {
      avisarError(e instanceof Error ? e.message : 'No se ha podido resolver');
    } finally {
      setOcupado(false);
    }
  }

  async function descartar() {
    const seguro = await confirmar({
      titulo: 'Descartar este dato',
      texto: 'Se quedará lo que ya está guardado y este dato no se usará.',
      accion: 'Descartar',
    });
    if (seguro) await resolver({ opcion: 'descartar' });
  }

  const { titulo, detalle, opciones } = explicar(conflicto, vista, resolver);
  return (
    <Tarjeta titulo={titulo}>
      <div className="text-lg">{detalle}</div>
      <p className="mt-1 text-pizarra">Guardado a las {horaLocal(conflicto.cambio.hechoEn)}.</p>
      <fieldset disabled={ocupado} className="mt-5 flex flex-wrap items-end gap-3 [&_button]:min-h-14">
        <legend className="sr-only">Opciones</legend>
        {opciones}
        <Boton onClick={() => void descartar()}>Descartar</Boton>
      </fieldset>
    </Tarjeta>
  );
}

type Explicacion = { titulo: string; detalle: ReactNode; opciones?: ReactNode };

function explicar(
  { cambio, motivo }: Conflicto,
  vista: Vista,
  resolver: (r: Resolucion) => Promise<void>,
): Explicacion {
  const deDorsal = (n: number) => vista.participantes.find((p) => p.dorsal === n);
  const crono = vista.edicion.crono;

  if (motivo === 'edicion_cerrada') {
    return {
      titulo: 'Llegó con la edición cerrada',
      detalle: <p>{describir(cambio)}. Para usarlo, reabre antes la edición.</p>,
      opciones: vista.edicion.estado === 'abierta' && (
        <Boton variante="principal" onClick={() => void resolver({ opcion: 'reintentar' })}>
          Volver a intentar
        </Boton>
      ),
    };
  }

  switch (cambio.tipo) {
    case 'participante.crear':
    case 'participante.editar': {
      const { nombre, dorsal } = cambio.datos;
      if (motivo === 'participante_no_existe') {
        return {
          titulo: `Corrección de ${nombre}`,
          detalle: <p>Se corrigieron sus datos, pero ya se había borrado.</p>,
        };
      }
      return {
        titulo: `Dos personas con el dorsal ${formatearDorsal(dorsal)}`,
        detalle: (
          <p>
            <strong>{nombre}</strong> se guardó con el dorsal {formatearDorsal(dorsal)}, que ya tiene{' '}
            <strong>{deDorsal(dorsal)?.nombre ?? 'otra persona'}</strong>.
          </p>
        ),
        opciones: <OtroDorsal alElegir={(d) => resolver({ opcion: 'cambiar_dorsal', dorsal: d })} />,
      };
    }

    case 'llegada.registrar': {
      const { dorsal, tiempoMs, participanteId } = cambio.datos;
      const p = vista.participantes.find((x) => x.id === participanteId) ?? deDorsal(dorsal);
      const tiempo = formatearTiempo(tiempoMs);
      if (motivo === 'llegada_duplicada') {
        const guardado = vista.llegadas.find((l) => l.participanteId === p?.id);
        return {
          titulo: `Dos tiempos para ${p?.nombre ?? `el dorsal ${formatearDorsal(dorsal)}`}`,
          detalle: (
            <p>
              Tiene guardado <strong>{guardado && formatearTiempo(guardado.tiempoMs)}</strong> y otro
              dispositivo tomó <strong>{tiempo}</strong>.
            </p>
          ),
          opciones: (
            <Boton variante="principal" onClick={() => void resolver({ opcion: 'usar_este_tiempo' })}>
              Usar {tiempo}
            </Boton>
          ),
        };
      }
      if (motivo === 'crono_distinto') {
        const sinPausas = crono.estado === 'en_marcha' && crono.acumuladoMs === 0 && crono.iniciadoEn;
        const recalculado = sinPausas
          ? formatearTiempo(Date.parse(cambio.hechoEn) - Date.parse(crono.iniciadoEn as string))
          : null;
        return {
          titulo: `Tiempo de ${p?.nombre ?? `el dorsal ${formatearDorsal(dorsal)}`} con otro crono`,
          detalle: (
            <p>
              El dispositivo que lo tomó marcaba <strong>{tiempo}</strong>
              {recalculado && (
                <>
                  . Con el crono actual serían <strong>{recalculado}</strong>
                </>
              )}
              .
            </p>
          ),
          opciones: (
            <>
              <Boton variante="principal" onClick={() => void resolver({ opcion: 'usar_este_tiempo' })}>
                Usar {tiempo}
              </Boton>
              {recalculado && (
                <Boton onClick={() => void resolver({ opcion: 'recalcular' })}>Usar {recalculado}</Boton>
              )}
            </>
          ),
        };
      }
      return {
        titulo: `Llegada del dorsal ${formatearDorsal(dorsal)}, sin inscribir`,
        detalle: (
          <p>
            Alguien cruzó la meta en <strong>{tiempo}</strong> con un dorsal que no está en la lista. Si lo
            inscribes en Registro, su tiempo se le asignará solo.
          </p>
        ),
        opciones: <OtroDorsal alElegir={(d) => resolver({ opcion: 'asignar_dorsal', dorsal: d })} />,
      };
    }

    case 'crono.iniciar':
      return {
        titulo: 'El crono se inició dos veces',
        detalle: (
          <p>
            Otro dispositivo lo inició a las <strong>{horaLocal(cambio.datos.iniciadoEn)}</strong>
            {crono.iniciadoEn && (
              <>
                . El que vale ahora empezó a las <strong>{horaLocal(crono.iniciadoEn)}</strong>
              </>
            )}
            .
          </p>
        ),
        opciones: (
          <Boton variante="principal" onClick={() => void resolver({ opcion: 'usar_este_inicio' })}>
            Usar el de las {horaLocal(cambio.datos.iniciadoEn)}
          </Boton>
        ),
      };

    default:
      return { titulo: 'Cambio que no se pudo aplicar', detalle: <p>{describir(cambio)}.</p> };
  }
}

function describir(c: Conflicto['cambio']): string {
  switch (c.tipo) {
    case 'participante.crear':
      return `Inscripción de ${c.datos.nombre} con el dorsal ${formatearDorsal(c.datos.dorsal)}`;
    case 'participante.editar':
      return `Corrección de ${c.datos.nombre} con el dorsal ${formatearDorsal(c.datos.dorsal)}`;
    case 'participante.borrar':
      return 'Borrado de un participante';
    case 'crono.iniciar':
      return `Inicio del crono a las ${horaLocal(c.datos.iniciadoEn)}`;
    case 'crono.pausar':
      return `Pausa del crono en ${formatearTiempo(c.datos.acumuladoMs)}`;
    case 'crono.reiniciar':
      return 'Puesta a cero del crono';
    case 'llegada.registrar':
      return `Llegada del dorsal ${formatearDorsal(c.datos.dorsal)} en ${formatearTiempo(c.datos.tiempoMs)}`;
    case 'llegada.borrar':
      return 'Borrado de un tiempo';
  }
}

function OtroDorsal({ alElegir }: { alElegir: (dorsal: number) => Promise<void> }) {
  const id = useId();
  return (
    <form
      noValidate
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const dorsal = leerDorsal(String(new FormData(e.currentTarget).get('dorsal')));
        if (dorsal === null) avisarError('Dorsal inválido');
        else void alElegir(dorsal);
      }}
    >
      <div className="w-36">
        <Campo id={id} name="dorsal" etiqueta="Otro dorsal" inputMode="numeric" />
      </div>
      <Boton type="submit" variante="principal">
        Usar este dorsal
      </Boton>
    </form>
  );
}

import type { Edicion } from '@ssp/shared/cambios';
import { useEffect } from 'react';
import type { Vista } from '../datos/almacen.ts';
import { api } from '../datos/api.ts';
import {
  actualizarEdiciones,
  almacen,
  elegirEdicion,
  sincronizador,
  useEdiciones,
} from '../datos/gestion.ts';
import { cambios, fechaLarga } from '../datos/textos.ts';
import { avisar, avisarError } from '../diseno/avisos.tsx';
import { Boton, Tarjeta } from '../diseno/componentes.tsx';
import { confirmar } from '../diseno/dialogo.tsx';
import { anioActual, NuevaEdicion } from './NuevaEdicion.tsx';

export function Ediciones({ vista }: { vista: Vista }) {
  const ediciones = useEdiciones() ?? [];
  const falta = !ediciones.some((e) => e.anio === anioActual());
  const sugerido = falta ? anioActual() : anioActual() + 1;

  useEffect(() => {
    // Sin conexión se muestra la última lista conocida; el aviso de conexión ya está a la vista.
    actualizarEdiciones().catch(() => {});
  }, []);

  async function cambiarEstado(e: Edicion) {
    const cerrar = e.estado === 'abierta';
    if (cerrar) {
      const faltan = (await almacen.pendientes()).filter((p) => p.edicionId === e.id).length;
      if (faltan > 0) {
        return avisarError(
          `Falta${faltan === 1 ? '' : 'n'} ${cambios(faltan)} por enviar. Espera a que vuelva la red.`,
        );
      }
    }
    const seguro = await confirmar(
      cerrar
        ? {
            titulo: `Cerrar la carrera de ${e.anio}`,
            texto:
              'La clasificación se publicará como definitiva y no se podrán cambiar datos. Podrás reabrirla.',
            accion: 'Cerrar carrera',
          }
        : {
            titulo: `Reabrir la carrera de ${e.anio}`,
            texto: 'La clasificación volverá a mostrarse como provisional y se podrán cambiar datos.',
            accion: 'Reabrir carrera',
          },
    );
    if (!seguro) return;
    try {
      await api.cambiarEstado(e.id, cerrar ? 'cerrada' : 'abierta');
      avisar(`Carrera de ${e.anio} ${cerrar ? 'cerrada' : 'reabierta'}`);
      await Promise.all([actualizarEdiciones(), sincronizador.sincronizar()]);
    } catch (fallo) {
      avisarError(fallo instanceof Error ? fallo.message : 'No se ha podido cambiar');
    }
  }

  async function trabajarCon(e: Edicion) {
    await elegirEdicion(e.id);
    void sincronizador.sincronizar();
    avisar(`Trabajas con la edición de ${e.anio}`);
  }

  return (
    <div className="grid gap-6">
      <Tarjeta titulo="Ediciones">
        <ul className="grid gap-3">
          {ediciones.map((e) => {
            const elegida = e.id === vista.edicion.id;
            return (
              <li
                key={e.id}
                className={`flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl p-4 ring-2 ring-inset ${elegida ? 'bg-hielo/40 ring-noche' : 'ring-escarcha'}`}
              >
                <span className="font-titular text-4xl font-extrabold tabular-nums">{e.anio}</span>
                <span className="min-w-40 flex-1">
                  <span className="block font-semibold">
                    {e.estado === 'abierta' ? 'Abierta' : 'Cerrada'}
                    {elegida && ' · en uso en este dispositivo'}
                  </span>
                  <span className="text-pizarra">{fechaLarga(e.fecha)}</span>
                </span>
                <span className="flex flex-wrap gap-2">
                  {!elegida && <Boton onClick={() => void trabajarCon(e)}>Trabajar con {e.anio}</Boton>}
                  <Boton
                    aria-label={`${e.estado === 'abierta' ? 'Cerrar' : 'Reabrir'} la carrera de ${e.anio}`}
                    onClick={() => void cambiarEstado(e)}
                  >
                    {e.estado === 'abierta' ? 'Cerrar' : 'Reabrir'}
                  </Boton>
                </span>
              </li>
            );
          })}
        </ul>
      </Tarjeta>
      <NuevaEdicion key={sugerido} titulo="Crear otra edición" anioSugerido={sugerido} />
    </div>
  );
}

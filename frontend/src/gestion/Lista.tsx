import type { Participante } from '@ssp/shared/cambios';
import { porDorsal } from '@ssp/shared/clasificacion';
import { formatearDorsal, leerDorsal, NOMBRE_MAXIMO } from '@ssp/shared/validacion';
import { type FormEvent, useState } from 'react';
import type { Vista } from '../datos/almacen.ts';
import { hacer } from '../datos/gestion.ts';
import { avisar, avisarError } from '../diseno/avisos.tsx';
import {
  Boton,
  BotonIcono,
  Campo,
  CampoCategoria,
  Dorsal,
  InsigniaCategoria,
  Tarjeta,
  Vacio,
} from '../diseno/componentes.tsx';
import { confirmar, Dialogo } from '../diseno/dialogo.tsx';
import { Lapiz, Papelera } from '../diseno/iconos.tsx';
import { MensajeError } from './MensajeError.tsx';

export function Lista({ vista }: { vista: Vista }) {
  const [editando, setEditando] = useState<Participante | null>(null);
  const cerrada = vista.edicion.estado === 'cerrada';

  async function borrar(p: Participante) {
    const tieneTiempo = vista.llegadas.some((l) => l.participanteId === p.id);
    const seguro = await confirmar({
      titulo: 'Borrar participante',
      texto: `Se borrará a ${p.nombre} (dorsal ${formatearDorsal(p.dorsal)})${tieneTiempo ? ' y también su tiempo' : ''}.`,
      accion: 'Borrar',
    });
    if (!seguro) return;
    await hacer(vista.edicion.id, { tipo: 'participante.borrar', datos: { participanteId: p.id } });
    avisar('Eliminado');
  }

  return (
    <Tarjeta titulo="Lista de participantes">
      {vista.participantes.length === 0 ? (
        <Vacio titulo="Todavía no hay nadie inscrito">
          Los atletas que añadas en Registro aparecerán aquí.
        </Vacio>
      ) : (
        <table className="w-full">
          <thead className="text-left text-pizarra">
            <tr className="border-b-2 border-escarcha">
              <th className="py-2 pr-3 font-semibold">Dorsal</th>
              <th className="py-2 pr-3 font-semibold">Nombre</th>
              <th className="hidden py-2 pr-3 font-semibold sm:table-cell">Categoría</th>
              {!cerrada && (
                <th className="w-24 py-2">
                  <span className="sr-only">Acciones</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {vista.participantes.toSorted(porDorsal).map((p) => (
              <tr key={p.id} className="border-b border-escarcha">
                <td className="py-2.5 pr-3">
                  <Dorsal numero={p.dorsal} />
                </td>
                <td className="py-2.5 pr-3 text-lg font-medium wrap-anywhere">
                  {p.nombre}
                  <span className="mt-1 block sm:hidden">
                    <InsigniaCategoria categoria={p.categoria} />
                  </span>
                </td>
                <td className="hidden py-2.5 pr-3 sm:table-cell">
                  <InsigniaCategoria categoria={p.categoria} />
                </td>
                {!cerrada && (
                  <td className="py-2.5">
                    <div className="flex justify-end">
                      <BotonIcono etiqueta={`Editar a ${p.nombre}`} onClick={() => setEditando(p)}>
                        <Lapiz />
                      </BotonIcono>
                      <BotonIcono etiqueta={`Borrar a ${p.nombre}`} onClick={() => void borrar(p)}>
                        <Papelera />
                      </BotonIcono>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {editando && <Edicion vista={vista} participante={editando} alCerrar={() => setEditando(null)} />}
    </Tarjeta>
  );
}

function Edicion({
  vista,
  participante,
  alCerrar,
}: {
  vista: Vista;
  participante: Participante;
  alCerrar: () => void;
}) {
  const [categoria, setCategoria] = useState(participante.categoria);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const dorsal = leerDorsal(String(datos.get('dorsal')));
    const nombre = String(datos.get('nombre')).trim();
    if (dorsal === null) return setError('Dorsal inválido');
    if (nombre === '') return setError('Nombre vacío');
    const r = await hacer(vista.edicion.id, {
      tipo: 'participante.editar',
      datos: { participanteId: participante.id, dorsal, nombre, categoria },
    });
    if (r.hecho) {
      avisar('Actualizado');
      alCerrar();
    } else if (r.motivo === 'dorsal_duplicado') setError(`El dorsal ${formatearDorsal(dorsal)} ya existe`);
    else {
      avisarError('Este participante ya no se puede cambiar');
      alCerrar();
    }
  }

  return (
    <Dialogo titulo="Editar participante" alCerrar={alCerrar}>
      <form onSubmit={guardar} noValidate className="grid gap-4">
        <Campo
          id="editar-dorsal"
          name="dorsal"
          etiqueta="Dorsal"
          inputMode="numeric"
          defaultValue={formatearDorsal(participante.dorsal)}
        />
        <Campo
          id="editar-nombre"
          name="nombre"
          etiqueta="Nombre completo"
          maxLength={NOMBRE_MAXIMO}
          defaultValue={participante.nombre}
        />
        <CampoCategoria nombre="editar-categoria" valor={categoria} alCambiar={setCategoria} />
        <MensajeError texto={error} />
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton type="submit" variante="principal">
            Guardar
          </Boton>
        </div>
      </form>
    </Dialogo>
  );
}

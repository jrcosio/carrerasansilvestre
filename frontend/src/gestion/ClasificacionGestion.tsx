import { clasificar, type Filtro, unirLlegadas } from '@ssp/shared/clasificacion';
import { generarCsv, nombreCsv } from '@ssp/shared/csv';
import { formatearTiempo } from '@ssp/shared/tiempo';
import { formatearDorsal } from '@ssp/shared/validacion';
import type { Vista } from '../datos/almacen.ts';
import { hacer } from '../datos/gestion.ts';
import { avisar, avisarError } from '../diseno/avisos.tsx';
import { Boton, BotonIcono, Dorsal, InsigniaCategoria, Tarjeta, Vacio } from '../diseno/componentes.tsx';
import { confirmar } from '../diseno/dialogo.tsx';
import { Papelera } from '../diseno/iconos.tsx';
import { Puesto } from '../diseno/Puesto.tsx';

const DESCARGAS: [Filtro, string][] = [
  ['general', 'General'],
  ['M', 'Masculina'],
  ['F', 'Femenina'],
];

export function ClasificacionGestion({ vista }: { vista: Vista }) {
  const filas = unirLlegadas(vista);
  const cerrada = vista.edicion.estado === 'cerrada';

  function descargar(filtro: Filtro) {
    const datos = clasificar(filas, filtro);
    if (datos.length === 0) return avisarError('No hay datos');
    const url = URL.createObjectURL(new Blob([generarCsv(datos)], { type: 'text/csv;charset=utf-8' }));
    const enlace = Object.assign(document.createElement('a'), {
      href: url,
      download: nombreCsv(vista.edicion.anio, filtro),
    });
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    avisar('Descargado');
  }

  async function borrar(llegadaId: string, nombre: string) {
    const seguro = await confirmar({
      titulo: 'Borrar tiempo',
      texto: `Se borrará el tiempo de ${nombre}. Podrás registrar su llegada otra vez.`,
      accion: 'Borrar',
    });
    if (!seguro) return;
    await hacer(vista.edicion.id, { tipo: 'llegada.borrar', datos: { llegadaId } });
    avisar('Tiempo eliminado');
  }

  return (
    <Tarjeta
      titulo="Clasificación"
      acciones={
        <div className="grid grow grid-cols-3 gap-2 sm:grow-0">
          {DESCARGAS.map(([filtro, texto]) => (
            <Boton
              key={filtro}
              aria-label={`Descargar ${texto.toLowerCase()}`}
              className="px-2 sm:px-4"
              onClick={() => descargar(filtro)}
            >
              <span aria-hidden="true">↓</span> {texto}
            </Boton>
          ))}
        </div>
      }
    >
      {vista.sinIdentificar.length > 0 && (
        <div className="mb-4 rounded-2xl bg-bengala px-4 py-3">
          <h3 className="text-lg">Sin identificar</h3>
          <ul>
            {vista.sinIdentificar.map((s) => (
              <li key={s.cambioId} className="tabular-nums">
                Dorsal {formatearDorsal(s.dorsal)}: {formatearTiempo(s.tiempoMs)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {filas.length === 0 ? (
        <Vacio titulo="Todavía no ha llegado nadie" />
      ) : (
        <table className="w-full">
          <thead className="text-left text-pizarra">
            <tr className="border-b-2 border-escarcha">
              <th className="py-2 pr-2 font-semibold">Pos.</th>
              <th className="py-2 pr-2 font-semibold">Dorsal</th>
              <th className="w-full py-2 pr-2 font-semibold">Nombre</th>
              <th className="hidden py-2 pr-2 font-semibold md:table-cell">Categoría</th>
              <th className="hidden py-2 pr-2 text-right font-semibold sm:table-cell">Tiempo</th>
              {!cerrada && (
                <th className="w-11 py-2">
                  <span className="sr-only">Acciones</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {clasificar(filas, 'general').map((f) => (
              <tr key={f.llegadaId} className="border-b border-escarcha">
                <td className="py-2.5 pr-2">
                  <Puesto posicion={f.posicion} />
                </td>
                <td className="py-2.5 pr-2">
                  <Dorsal numero={f.dorsal} />
                </td>
                <td className="py-2.5 pr-2 text-lg font-medium wrap-anywhere">
                  {f.nombre}
                  <span
                    className="block font-titular font-extrabold tabular-nums sm:hidden"
                    aria-hidden="true"
                  >
                    {formatearTiempo(f.tiempoMs)}
                  </span>
                </td>
                <td className="hidden py-2.5 pr-2 md:table-cell">
                  <InsigniaCategoria categoria={f.categoria} />
                </td>
                <td
                  data-testid="tiempo"
                  className="py-2.5 pr-2 text-right font-titular text-xl font-extrabold tabular-nums max-sm:sr-only"
                >
                  {formatearTiempo(f.tiempoMs)}
                </td>
                {!cerrada && (
                  <td className="py-2.5">
                    <BotonIcono
                      etiqueta={`Borrar el tiempo de ${f.nombre}`}
                      onClick={() => void borrar(f.llegadaId, f.nombre)}
                    >
                      <Papelera />
                    </BotonIcono>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Tarjeta>
  );
}

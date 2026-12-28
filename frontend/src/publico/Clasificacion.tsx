import { clasificar, type Filtro } from '@ssp/shared/clasificacion';
import { formatearTiempo } from '@ssp/shared/tiempo';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import type { ClasificacionPublica } from '../datos/api.ts';
import { plural } from '../datos/textos.ts';
import { Dorsal, Vacio } from '../diseno/componentes.tsx';
import { Confeti } from '../diseno/ilustraciones/Confeti.tsx';
import { Puesto } from '../diseno/Puesto.tsx';
import { Portada } from './Portada.tsx';
import { SelectorAnio } from './SelectorAnio.tsx';
import { SinDatos } from './SinDatos.tsx';
import { useDirecto } from './useDirecto.ts';

export function Clasificacion() {
  const { anio: texto } = useParams();
  const anio = texto === undefined ? null : /^\d{4}$/.test(texto) ? Number(texto) : 0;
  const directo = useDirecto(anio);
  const anios = 'anios' in directo ? directo.anios : [];
  const elegido = directo.fase === 'lista' ? directo.datos.anio : anio;

  return (
    <div className="min-h-dvh bg-nieve">
      <title>{`San Silvestre Purriega${elegido ? ` ${elegido}` : ''}`}</title>
      <Portada fecha={directo.fase === 'lista' ? directo.datos.fecha : null} />
      <main className="mx-auto max-w-4xl px-4 pb-16">
        {anios.length > 0 && <SelectorAnio anios={anios} elegido={elegido} />}
        {directo.fase === 'cargando' && <Vacio titulo="Buscando los tiempos…" />}
        {directo.fase === 'fallo' && (
          <Vacio titulo="No se puede cargar la clasificación">
            No hay conexión con el servidor. Se volverá a intentar en unos segundos.
          </Vacio>
        )}
        {directo.fase === 'sin_ediciones' && <SinDatos />}
        {directo.fase === 'sin_datos' && <SinDatos anio={texto ?? ''} />}
        {directo.fase === 'lista' && (
          <Resultados key={directo.datos.anio} datos={directo.datos} alDia={directo.alDia} />
        )}
      </main>
      <footer className="border-t-2 border-escarcha py-4 text-center">
        <Link
          to="/gestion"
          className="inline-flex min-h-11 items-center px-4 text-pizarra underline-offset-4 hover:underline"
        >
          Organización
        </Link>
      </footer>
    </div>
  );
}

const FILTROS: [Filtro, string][] = [
  ['general', 'General'],
  ['M', 'Masculina'],
  ['F', 'Femenina'],
];

function Resultados({ datos, alDia }: { datos: ClasificacionPublica; alDia: boolean }) {
  const [filtro, setFiltro] = useState<Filtro>('general');
  const filas = clasificar(datos.llegadas, filtro);
  const abierta = datos.estado === 'abierta';

  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-3xl sm:text-4xl">Clasificación {datos.anio}</h2>
        <span
          className={`rounded-full px-4 py-1 font-semibold ${abierta ? 'bg-bengala text-noche' : 'bg-prado text-white'}`}
        >
          {abierta ? 'Provisional' : 'Definitiva'}
        </span>
      </div>
      <p className="mt-2 text-lg text-pizarra">
        {plural(datos.llegadas.length, 'llegada', 'llegadas')}
        {abierta && ' · se actualiza sola'}
      </p>
      {!alDia && (
        <p role="status" className="mt-3 rounded-2xl bg-bengala px-4 py-3 font-semibold">
          Sin conexión. Estos son los últimos tiempos recibidos.
        </p>
      )}

      <fieldset className="mt-5 inline-flex rounded-2xl bg-escarcha p-1">
        <legend className="sr-only">Categoría</legend>
        {FILTROS.map(([valor, texto]) => (
          <button
            key={valor}
            type="button"
            aria-pressed={filtro === valor}
            onClick={() => setFiltro(valor)}
            className="min-h-11 rounded-xl px-4 font-semibold text-noche hover:bg-white/60 aria-pressed:bg-noche aria-pressed:text-white sm:px-6"
          >
            {texto}
          </button>
        ))}
      </fieldset>

      {filas.length === 0 ? (
        <Vacio titulo="Todavía no ha llegado nadie">
          {abierta && 'En cuanto alguien cruce la meta, aparecerá aquí.'}
        </Vacio>
      ) : (
        <div className="relative">
          {abierta && <Confeti key={filtro} llegadas={filas.length} />}
          <Podio filas={filas.slice(0, 3)} />
          <Resto filas={filas.slice(3)} />
        </div>
      )}
    </>
  );
}

type Fila = ReturnType<typeof clasificar>[number];

const ESCALON: Record<number, string> = {
  1: 'sm:order-2 bg-bengala',
  2: 'sm:order-1 sm:mt-9 bg-escarcha',
  3: 'sm:order-3 sm:mt-16 bg-bronce',
};

function Podio({ filas }: { filas: Fila[] }) {
  return (
    <ol className="mt-6 grid gap-3 sm:mt-10 sm:grid-cols-3">
      {filas.map((f) => (
        <li
          key={f.dorsal}
          data-testid="puesto"
          data-posicion={f.posicion}
          className={`flex animate-[entrar_.4s_ease-out] items-center gap-4 rounded-3xl px-5 py-4 text-noche sm:flex-col sm:gap-2 sm:py-6 sm:text-center ${ESCALON[f.posicion]}`}
        >
          <span className="w-9 shrink-0 text-center font-titular text-5xl leading-none font-extrabold sm:w-auto sm:text-7xl">
            {f.posicion}
          </span>
          <span className="min-w-0 flex-1 sm:w-full">
            <span className="block text-xl leading-tight font-semibold wrap-anywhere">{f.nombre}</span>
            <span className="mt-1 block font-titular text-2xl font-extrabold tabular-nums">
              {formatearTiempo(f.tiempoMs)}
            </span>
          </span>
          <Dorsal numero={f.dorsal} grande />
        </li>
      ))}
    </ol>
  );
}

function Resto({ filas }: { filas: Fila[] }) {
  if (filas.length === 0) return null;
  return (
    <ol start={4} className="mt-6 overflow-hidden rounded-3xl bg-white shadow-tarjeta">
      {filas.map((f) => (
        <li
          key={f.dorsal}
          data-testid="puesto"
          data-posicion={f.posicion}
          className="grid grid-cols-[auto_auto_1fr] items-center gap-x-3 border-b border-escarcha px-3 py-3 last:border-0 sm:grid-cols-[auto_auto_1fr_auto] sm:px-6"
        >
          <Puesto posicion={f.posicion} />
          <Dorsal numero={f.dorsal} />
          <span className="text-lg leading-tight font-medium wrap-anywhere">{f.nombre}</span>
          <span className="font-titular text-lg font-extrabold tabular-nums max-sm:col-start-3">
            {formatearTiempo(f.tiempoMs)}
          </span>
        </li>
      ))}
    </ol>
  );
}

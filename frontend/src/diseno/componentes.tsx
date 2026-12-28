import type { Categoria } from '@ssp/shared/cambios';
import { formatearDorsal } from '@ssp/shared/validacion';
import type { ComponentProps, ReactNode } from 'react';

const VARIANTES = {
  principal: 'bg-rojo text-white hover:bg-rojo-vivo',
  confirmar: 'bg-prado text-white hover:bg-prado-vivo',
  suave: 'bg-white text-noche ring-2 ring-inset ring-escarcha hover:bg-escarcha',
};

export function Boton({
  variante = 'suave',
  className = '',
  type = 'button',
  ...resto
}: ComponentProps<'button'> & { variante?: keyof typeof VARIANTES }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:bg-escarcha disabled:text-pizarra ${VARIANTES[variante]} ${className}`}
      {...resto}
    />
  );
}

export function BotonIcono({
  etiqueta,
  children,
  ...resto
}: ComponentProps<'button'> & { etiqueta: string }) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      title={etiqueta}
      className="inline-grid size-11 shrink-0 place-items-center rounded-lg text-pizarra transition-colors hover:bg-escarcha hover:text-noche"
      {...resto}
    >
      {children}
    </button>
  );
}

export const CLASE_CAMPO =
  'min-h-14 w-full rounded-xl border-2 border-pizarra/50 bg-white px-4 text-lg text-noche placeholder:text-pizarra hover:border-pizarra focus:border-noche';

export function Campo({
  etiqueta,
  className = '',
  ...resto
}: ComponentProps<'input'> & { etiqueta: string; id: string }) {
  return (
    <div>
      <label htmlFor={resto.id} className="mb-1.5 block font-semibold">
        {etiqueta}
      </label>
      <input className={`${CLASE_CAMPO} ${className}`} {...resto} />
    </div>
  );
}

const CATEGORIAS: [Categoria, string][] = [
  ['M', 'Masculino'],
  ['F', 'Femenino'],
];

/** Dos botones grandes. Con el foco dentro, las teclas M y F eligen sin usar las flechas. */
export function CampoCategoria({
  valor,
  alCambiar,
  nombre,
}: {
  valor: Categoria | null;
  alCambiar: (c: Categoria) => void;
  nombre: string;
}) {
  return (
    <fieldset
      onKeyDown={(e) => {
        const tecla = e.key.toUpperCase();
        if (tecla === 'M' || tecla === 'F') alCambiar(tecla);
      }}
    >
      <legend className="mb-1.5 font-semibold">Categoría</legend>
      <div className="grid grid-cols-2 gap-2">
        {CATEGORIAS.map(([clave, texto]) => (
          <label
            key={clave}
            className="flex min-h-14 items-center justify-center rounded-xl border-2 border-pizarra/50 bg-white px-3 font-semibold hover:border-pizarra has-checked:border-noche has-checked:bg-noche has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-rojo"
          >
            <input
              type="radio"
              name={nombre}
              value={clave}
              checked={valor === clave}
              onChange={() => alCambiar(clave)}
              className="sr-only"
            />
            {texto}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** El dorsal de papel con sus dos imperdibles: el motivo que une la parte pública y la gestión. */
export function Dorsal({ numero, grande = false }: { numero: number; grande?: boolean }) {
  return (
    <span
      className={`relative inline-grid place-items-center rounded-md border border-noche/25 bg-white font-titular font-extrabold text-noche tabular-nums shadow-sm before:absolute before:rounded-full before:bg-rojo after:absolute after:rounded-full after:bg-rojo ${
        grande
          ? 'min-w-18 px-3 pt-3 pb-1.5 text-3xl before:top-1.5 before:left-1.5 before:size-1.5 after:top-1.5 after:right-1.5 after:size-1.5'
          : 'min-w-12 px-2 pt-2 pb-0.5 text-lg before:top-1 before:left-1 before:size-1 after:top-1 after:right-1 after:size-1'
      }`}
    >
      {formatearDorsal(numero)}
    </span>
  );
}

export function InsigniaCategoria({ categoria }: { categoria: Categoria }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-0.5 text-sm font-semibold text-noche ${categoria === 'M' ? 'bg-hielo' : 'bg-bengala'}`}
    >
      {categoria === 'M' ? 'Masculino' : 'Femenino'}
    </span>
  );
}

export function Tarjeta({
  titulo,
  acciones,
  children,
}: {
  titulo?: string;
  acciones?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-tarjeta sm:p-7">
      {(titulo || acciones) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {titulo && <h2 className="text-2xl">{titulo}</h2>}
          {acciones}
        </div>
      )}
      {children}
    </section>
  );
}

export function Vacio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="py-10 text-center">
      <p className="font-titular text-xl font-bold">{titulo}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-pizarra">{children}</div>}
    </div>
  );
}

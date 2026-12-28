import type { Categoria } from '@ssp/shared/cambios';
import { formatearDorsal, leerDorsal, NOMBRE_MAXIMO } from '@ssp/shared/validacion';
import { type FormEvent, useRef, useState } from 'react';
import type { Vista } from '../datos/almacen.ts';
import { hacer } from '../datos/gestion.ts';
import { avisar, avisarError } from '../diseno/avisos.tsx';
import { Boton, Campo, CampoCategoria, Tarjeta } from '../diseno/componentes.tsx';

export function Registro({ vista }: { vista: Vista }) {
  const cerrada = vista.edicion.estado === 'cerrada';
  return (
    <div className="grid gap-6">
      {!cerrada && <Formulario vista={vista} />}
      <Contadores vista={vista} />
    </div>
  );
}

function Formulario({ vista }: { vista: Vista }) {
  const campoDorsal = useRef<HTMLInputElement>(null);
  const campoNombre = useRef<HTMLInputElement>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const [categoria, setCategoria] = useState<Categoria | null>(null);

  async function anadir(e: FormEvent) {
    e.preventDefault();
    const inDorsal = campoDorsal.current as HTMLInputElement;
    const inNombre = campoNombre.current as HTMLInputElement;
    const falla = (texto: string, campo: HTMLElement | null | undefined) => {
      avisarError(texto);
      campo?.focus();
    };

    if (inDorsal.value.trim() === '') return falla('Introduce un dorsal', inDorsal);
    const dorsal = leerDorsal(inDorsal.value);
    if (dorsal === null) return falla('Dorsal inválido', inDorsal);
    const nombre = inNombre.value.trim();
    if (nombre === '') return falla('Introduce el nombre', inNombre);
    if (!categoria) {
      return falla(
        'Selecciona la categoría',
        formulario.current?.querySelector('input[type=radio]') as HTMLElement,
      );
    }
    if (vista.participantes.some((p) => p.dorsal === dorsal)) {
      return falla(`El dorsal ${formatearDorsal(dorsal)} ya existe`, inDorsal);
    }

    // Se vacía antes de guardar: el siguiente atleta se puede teclear sin esperar.
    inDorsal.value = '';
    inNombre.value = '';
    setCategoria(null);
    inDorsal.focus();

    const datos = { participanteId: crypto.randomUUID(), dorsal, nombre, categoria };
    const r = await hacer(vista.edicion.id, { tipo: 'participante.crear', datos });
    if (r.hecho) avisar(`Añadido: ${nombre} (dorsal ${formatearDorsal(dorsal)})`);
    else avisarError(`No se ha añadido a ${nombre}: el dorsal ${formatearDorsal(dorsal)} ya existe`);
  }

  return (
    <Tarjeta titulo="Registro de participantes">
      <form
        ref={formulario}
        onSubmit={anadir}
        onKeyDown={(e) => {
          // En las categorías, Intro también añade.
          if (e.key === 'Enter' && (e.target as HTMLInputElement).type === 'radio') {
            e.preventDefault();
            formulario.current?.requestSubmit();
          }
        }}
        noValidate
        autoComplete="off"
        className="grid items-end gap-4 md:grid-cols-[9rem_1fr_17rem_auto]"
      >
        <Campo
          ref={campoDorsal}
          id="dorsal"
          etiqueta="Dorsal"
          inputMode="numeric"
          autoFocus
          className="font-titular text-2xl font-extrabold"
        />
        <Campo ref={campoNombre} id="nombre" etiqueta="Nombre completo" maxLength={NOMBRE_MAXIMO} />
        <CampoCategoria nombre="categoria" valor={categoria} alCambiar={setCategoria} />
        <Boton type="submit" variante="principal" className="min-h-14 px-7 text-lg">
          Añadir
        </Boton>
      </form>
    </Tarjeta>
  );
}

function Contadores({ vista }: { vista: Vista }) {
  const de = (c: Categoria) => vista.participantes.filter((p) => p.categoria === c).length;
  const datos = [
    ['Inscritos', vista.participantes.length, 'total', 'bg-noche text-white'],
    ['Masculino', de('M'), 'total-m', 'bg-hielo text-noche'],
    ['Femenino', de('F'), 'total-f', 'bg-bengala text-noche'],
  ] as const;
  return (
    <dl className="grid grid-cols-3 gap-3 sm:gap-5">
      {datos.map(([texto, valor, id, color]) => (
        <div key={id} className={`flex flex-col-reverse rounded-3xl px-4 py-5 text-center ${color}`}>
          <dt className="font-semibold">{texto}</dt>
          <dd data-testid={id} className="font-titular text-4xl font-extrabold tabular-nums sm:text-6xl">
            {valor}
          </dd>
        </div>
      ))}
    </dl>
  );
}

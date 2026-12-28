import { type ReactNode, useEffect, useRef, useSyncExternalStore } from 'react';
import { Boton } from './componentes.tsx';

export function Dialogo({
  titulo,
  alCerrar,
  children,
}: {
  titulo: string;
  alCerrar: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-3xl bg-white p-6 text-noche shadow-2xl"
    >
      <h2 className="mb-4 text-2xl">{titulo}</h2>
      {children}
    </dialog>
  );
}

type Pregunta = { titulo: string; texto: string; accion: string };
let actual: (Pregunta & { responder: (si: boolean) => void }) | null = null;
const oyentes = new Set<() => void>();
const publicar = () => {
  for (const f of oyentes) f();
};

/** Pide confirmación antes de una acción que no se puede deshacer. */
export function confirmar(pregunta: Pregunta): Promise<boolean> {
  actual?.responder(false);
  return new Promise((resolver) => {
    actual = {
      ...pregunta,
      responder: (si) => {
        actual = null;
        publicar();
        resolver(si);
      },
    };
    publicar();
  });
}

export function Confirmacion() {
  const pregunta = useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
    () => actual,
  );
  if (!pregunta) return null;
  return (
    <Dialogo key={pregunta.titulo} titulo={pregunta.titulo} alCerrar={() => pregunta.responder(false)}>
      <p className="text-lg text-pizarra">{pregunta.texto}</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Boton onClick={() => pregunta.responder(false)}>Cancelar</Boton>
        <Boton variante="principal" onClick={() => pregunta.responder(true)}>
          {pregunta.accion}
        </Boton>
      </div>
    </Dialogo>
  );
}

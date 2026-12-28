import { useEffect, useRef, useSyncExternalStore } from 'react';

type Aviso = { id: number; texto: string; error: boolean };

const DURACION_MS = 4000;
const DURACION_ERROR_MS = 7000;
let avisos: Aviso[] = [];
let siguiente = 0;
const oyentes = new Set<() => void>();

function publicar(nuevos: Aviso[]) {
  avisos = nuevos;
  for (const f of oyentes) f();
}

function mostrar(texto: string, error: boolean) {
  const id = siguiente++;
  publicar([...avisos.slice(-2), { id, texto, error }]);
  setTimeout(() => publicar(avisos.filter((a) => a.id !== id)), error ? DURACION_ERROR_MS : DURACION_MS);
}

export const avisar = (texto: string) => mostrar(texto, false);
export const avisarError = (texto: string) => mostrar(texto, true);

/** Los avisos van arriba: abajo los taparía el teclado del móvil, que en la meta está siempre abierto. */
export function Avisos() {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Con el teclado abierto, iOS desplaza la parte visible sin mover los elementos fijos.
    const visible = window.visualViewport;
    const colocar = () => caja.current?.style.setProperty('--arriba', `${visible?.offsetTop ?? 0}px`);
    visible?.addEventListener('resize', colocar);
    visible?.addEventListener('scroll', colocar);
    return () => {
      visible?.removeEventListener('resize', colocar);
      visible?.removeEventListener('scroll', colocar);
    };
  }, []);

  const lista = useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
    () => avisos,
  );
  return (
    <div
      ref={caja}
      aria-live="assertive"
      className="pointer-events-none fixed inset-x-4 top-[calc(var(--arriba,0px)+0.75rem)] z-50 flex flex-col items-center gap-2"
    >
      {lista.map((a) => (
        <p
          key={a.id}
          className={`flex max-w-md animate-[entrar_.2s_ease-out] items-center gap-3 rounded-2xl px-5 py-4 text-lg font-semibold text-white shadow-xl ${a.error ? 'bg-rojo' : 'bg-prado'}`}
        >
          <span aria-hidden="true">{a.error ? '✕' : '✓'}</span>
          <span>{a.texto}</span>
        </p>
      ))}
    </div>
  );
}

import { Link } from 'react-router';
import type { EdicionPublica } from '../datos/api.ts';

export function SelectorAnio({ anios, elegido }: { anios: EdicionPublica[]; elegido: number | null }) {
  return (
    <nav aria-label="Años" className="mt-6">
      <ul className="flex flex-wrap gap-2">
        {anios.map(({ anio }) => (
          <li key={anio}>
            <Link
              to={`/${anio}`}
              preventScrollReset
              aria-current={anio === elegido ? 'page' : undefined}
              className="inline-flex min-h-12 items-center rounded-2xl bg-white px-5 font-titular text-xl font-extrabold tabular-nums ring-2 ring-escarcha ring-inset hover:bg-escarcha aria-[current=page]:bg-rojo aria-[current=page]:text-white aria-[current=page]:ring-0"
            >
              {anio}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

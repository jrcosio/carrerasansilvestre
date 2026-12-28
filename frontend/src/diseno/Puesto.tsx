const MEDALLAS: Record<number, string> = {
  1: 'bg-bengala text-noche',
  2: 'bg-escarcha text-noche',
  3: 'bg-bronce text-noche',
};

export function Puesto({ posicion }: { posicion: number }) {
  return (
    <span
      className={`inline-grid size-10 place-items-center rounded-full font-titular text-lg font-extrabold tabular-nums ${MEDALLAS[posicion] ?? ''}`}
    >
      {posicion}
    </span>
  );
}

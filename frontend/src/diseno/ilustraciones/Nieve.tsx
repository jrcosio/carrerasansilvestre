/** Copos y chispas de bengala. Las posiciones son fijas para que no cambien entre visitas. */
const COPOS = Array.from({ length: 28 }, (_, i) => ({
  izquierda: (i * 37 + 11) % 100,
  lado: 4 + ((i * 7) % 6),
  duracion: 11 + ((i * 5) % 9),
  retraso: -((i * 13) % 20),
  deriva: ((i * 29) % 90) - 45,
}));

const CHISPAS = [
  [8, 18, 22],
  [31, 9, 15],
  [57, 15, 26],
  [72, 34, 14],
  [90, 12, 20],
] as const;

export function Nieve() {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      {CHISPAS.map(([x, y, lado], i) => (
        <svg
          key={x}
          aria-hidden="true"
          viewBox="-12 -12 24 24"
          className="absolute"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: lado,
            animation: `chispear ${2.4 + i * 0.5}s ease-in-out ${-i}s infinite`,
          }}
        >
          <path fill="#FFC93C" d="M0-12 2-2 12 0 2 2 0 12-2 2-12 0-2-2Z" />
        </svg>
      ))}
      {COPOS.map((c) => (
        <span
          key={`${c.izquierda}-${c.retraso}`}
          className="absolute -top-3 rounded-full bg-white/80 motion-reduce:hidden"
          style={
            {
              left: `${c.izquierda}%`,
              width: c.lado,
              height: c.lado,
              '--deriva': `${c.deriva}px`,
              animation: `nevar ${c.duracion}s linear ${c.retraso}s infinite`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

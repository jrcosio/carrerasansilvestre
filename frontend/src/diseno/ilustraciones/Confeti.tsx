import { useEffect, useRef, useState } from 'react';

const COLORES = ['#FFC93C', '#C8202F', '#BFE3F5', '#1B6B50'];
const PIEZAS = Array.from({ length: 26 }, (_, i) => ({
  color: COLORES[i % COLORES.length],
  dx: `${Math.round(Math.cos((i / 26) * Math.PI * 2) * (90 + ((i * 31) % 110)))}px`,
  dy: `${Math.round(Math.sin((i / 26) * Math.PI * 2) * 70 + 90 + ((i * 17) % 60))}px`,
}));

/** Celebra cada llegada nueva mientras se mira la página. No aparece con movimiento reducido. */
export function Confeti({ llegadas }: { llegadas: number }) {
  const previas = useRef(llegadas);
  const [tanda, setTanda] = useState(0);
  useEffect(() => {
    if (llegadas > previas.current) setTanda((t) => t + 1);
    previas.current = llegadas;
  }, [llegadas]);
  if (tanda === 0) return null;
  return (
    <div
      key={tanda}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-10 motion-reduce:hidden"
    >
      {PIEZAS.map((p, i) => (
        <span
          key={i}
          className="absolute top-0 left-1/2 h-3 w-2 rounded-[2px]"
          style={
            {
              background: p.color,
              '--dx': p.dx,
              '--dy': p.dy,
              animation: 'confeti 1.5s cubic-bezier(.15,.7,.4,1) forwards',
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

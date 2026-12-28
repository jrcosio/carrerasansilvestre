/**
 * Inspirada en Peña Labra: una larga rampa que acaba en un cortado de roca. La cumbre queda a la derecha
 * para que el título siempre tenga detrás un color liso. Cada capa se adapta al ancho sin recortarse.
 */
export function PenaLabra() {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 420"
        preserveAspectRatio="none"
        className="absolute right-0 bottom-0 h-[62%] w-full min-w-155 sm:h-[90%]"
      >
        <path
          className="fill-noche-alta"
          d="M0 262 110 226 205 246 330 184 420 214 520 160 610 200 720 158 830 206 960 128 1080 168 1200 130V420H0Z"
        />
        <path
          fill="#2B4A8C"
          d="M0 376 170 350 330 310 480 264 610 214 730 162 830 112 905 66 965 40 1002 46 1014 92 1030 110 1038 168 1062 192 1088 222 1200 262V420H0Z"
        />
        <path
          className="fill-nieve"
          d="M730 162 830 112 905 66 965 40 1002 46 1008 74 978 94 962 76 940 104 914 96 890 122 858 120 832 142 798 144 772 158Z"
        />
        <path
          stroke="#12234A"
          strokeWidth="4"
          strokeLinecap="round"
          opacity=".45"
          d="m1006 104-9 42m30-22-8 38m-46-46-7 38m-36-16-9 34m122 32-7 26"
        />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 1200 120" className="absolute right-0 bottom-0 w-full min-w-190">
        <path className="fill-prado" d="M0 72Q150 30 320 52T640 40 940 56 1200 38V120H0Z" />
        <g className="fill-prado-vivo">
          {[36, 92, 128, 246, 300, 500, 548, 1040, 1096, 1160].map((x, i) => (
            <path key={x} d={`M${x} ${20 + (i % 3) * 8}l17 34h-9l14 26h-44l14-26h-9Z`} />
          ))}
        </g>
      </svg>
    </div>
  );
}

/** El primer plano de nieve, por delante de la mascota. */
export function Nevada() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 40"
      preserveAspectRatio="none"
      className="absolute inset-x-0 bottom-0 h-5 w-full sm:h-9"
    >
      <path className="fill-nieve" d="M0 14Q200-6 430 14T820 12 1200 14V41H0Z" />
    </svg>
  );
}

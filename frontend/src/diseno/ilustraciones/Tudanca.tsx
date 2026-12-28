/** La mascota: una vaca tudanca, la raza del valle, con gorro de Nochevieja y el dorsal 31. */
export function Tudanca({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 260 296" className={className}>
      {/* Cuerpo */}
      <path fill="#565D74" d="M46 296v-26c-4-52 18-88 84-88s88 36 84 88v26Z" />
      <path
        fill="#474D63"
        d="M46 296v-26c-3-40 9-70 38-82-8 24-6 58 0 82v26Zm168 0v-26c3-40-9-70-38-82 8 24 6 58 0 82v26Z"
      />
      {/* Cuernos en lira, claros con la punta oscura */}
      <path
        fill="#F3E9D2"
        d="M92 92C60 92 34 74 26 40c8 14 26 26 44 30 12 2 24 4 32 10Zm76 0c32 0 58-18 66-52-8 14-26 26-44 30-12 2-24 4-32 10Z"
      />
      <path
        fill="#2B3148"
        d="M26 40C22 26 26 14 36 6c-4 14-2 26 6 38l5 10C38 51 31 46 26 40Zm208 0c4-14 0-26-10-34 4 14 2 26-6 38l-5 10c9-3 16-8 21-14Z"
      />
      {/* Orejas */}
      <path
        fill="#565D74"
        d="M88 104c-22-8-46-4-60 12 14 14 42 16 62 6Zm84 0c22-8 46-4 60 12-14 14-42 16-62 6Z"
      />
      <path fill="#E7DFD3" d="M82 108c-16-4-30-2-42 7 12 7 28 8 42 2Zm96 0c16-4 30-2 42 7-12 7-28 8-42 2Z" />
      {/* Cabeza */}
      <path
        fill="#6C738C"
        d="M130 74c30 0 46 14 46 40 0 22-8 36-12 54-4 20-14 32-34 32s-30-12-34-32c-4-18-12-32-12-54 0-26 16-40 46-40Z"
      />
      <path
        fill="#565D74"
        d="M88 118c8-10 18-12 26-6-2 14-10 22-20 26-4-6-6-12-6-20Zm84 0c-8-10-18-12-26-6 2 14 10 22 20 26 4-6 6-12 6-20Z"
      />
      {/* Ojos */}
      <circle cx="102" cy="124" r="8" fill="#12234A" />
      <circle cx="158" cy="124" r="8" fill="#12234A" />
      <circle cx="105" cy="121" r="2.8" fill="#fff" />
      <circle cx="161" cy="121" r="2.8" fill="#fff" />
      {/* Hocico con su orla blanca */}
      <path fill="#F3EDE2" d="M130 150c24 0 36 12 36 28 0 18-16 28-36 28s-36-10-36-28c0-16 12-28 36-28Z" />
      <path fill="#2B3148" d="M130 158c18 0 27 7 27 15 0 9-12 14-27 14s-27-5-27-14c0-8 9-15 27-15Z" />
      <circle cx="118" cy="172" r="3.6" fill="#6C738C" />
      <circle cx="142" cy="172" r="3.6" fill="#6C738C" />
      <path fill="none" stroke="#2B3148" strokeWidth="3" strokeLinecap="round" d="M116 194c8 6 20 6 28 0" />
      {/* Gorro */}
      <path fill="#C8202F" d="M88 80c2-34 22-58 52-60 22-2 40 10 52 32-14-6-24-4-30 2 6 8 9 16 10 26Z" />
      <path fill="#A51824" d="M162 54c6-6 16-8 30-2-12-22-30-34-52-32 14 6 20 18 22 34Z" />
      <circle cx="194" cy="58" r="13" fill="#fff" />
      <rect x="78" y="72" width="104" height="22" rx="11" fill="#fff" />
      {/* Dorsal con imperdibles */}
      <g transform="rotate(-3 130 238)">
        <rect x="92" y="212" width="76" height="52" rx="6" fill="#fff" />
        <circle cx="99" cy="219" r="2.6" fill="#C8202F" />
        <circle cx="161" cy="219" r="2.6" fill="#C8202F" />
        <text
          x="130"
          y="254"
          textAnchor="middle"
          fontSize="38"
          className="fill-noche font-titular font-extrabold"
        >
          31
        </text>
      </g>
    </svg>
  );
}

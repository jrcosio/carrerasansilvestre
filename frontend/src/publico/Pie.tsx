import { Link } from 'react-router';
import polaciones from '../diseno/imagenes/escudo-polaciones.webp';
import tudanca from '../diseno/imagenes/escudo-tudanca.webp';
import penasagra from '../diseno/imagenes/logo-penasagra.webp';

const ORGANIZAN = [
  { nombre: 'Ayuntamiento de Polaciones', escudo: polaciones },
  { nombre: 'Ayuntamiento de Tudanca', escudo: tudanca },
];

export function Pie() {
  return (
    <footer className="relative bg-noche pt-16 text-white sm:pt-20">
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 40"
        preserveAspectRatio="none"
        className="absolute inset-x-0 -top-px h-5 w-full sm:h-9"
      >
        <path className="fill-nieve" d="M0 0H1200V22Q980 44 760 24T360 26 0 24Z" />
      </svg>
      <div className="mx-auto grid max-w-4xl gap-12 px-4 sm:grid-cols-2 sm:gap-8">
        <section aria-labelledby="organizan">
          <h2 id="organizan" className="text-2xl text-bengala">
            Organizan
          </h2>
          <ul className="mt-5 grid gap-5">
            {ORGANIZAN.map(({ nombre, escudo }) => (
              <li key={nombre} className="flex items-center gap-4 text-lg font-medium">
                <img src={escudo} alt="" width={128} height={177} loading="lazy" className="h-auto w-16" />
                {nombre}
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="colabora">
          <h2 id="colabora" className="text-2xl text-bengala">
            Colabora
          </h2>
          <img
            src={penasagra}
            alt="Trail Peñasagra. Corremos por Adriana"
            width={720}
            height={232}
            loading="lazy"
            className="mt-5 h-auto w-full max-w-80"
          />
          <p className="mt-4 text-lg font-medium">Asociación PeñaSagra</p>
        </section>
      </div>
      <div className="mt-12 border-t border-noche-alta py-3 text-center">
        <Link
          to="/gestion"
          className="inline-flex min-h-11 items-center px-4 text-hielo underline-offset-4 hover:underline"
        >
          Gestión de la carrera
        </Link>
      </div>
    </footer>
  );
}

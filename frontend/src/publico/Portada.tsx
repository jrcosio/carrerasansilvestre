import { Link } from 'react-router';
import { fechaLarga } from '../datos/textos.ts';
import { Nieve } from '../diseno/ilustraciones/Nieve.tsx';
import { PenaLabra } from '../diseno/ilustraciones/PenaLabra.tsx';
import { Mascota } from '../diseno/Mascota.tsx';

export function Portada({ fecha }: { fecha: string | null }) {
  return (
    <header className="relative overflow-hidden bg-noche text-white">
      <PenaLabra />
      <Nieve />
      <div className="relative mx-auto grid max-w-4xl grid-cols-[1fr_auto] items-end gap-x-2 px-4 pt-10 sm:pt-16">
        <div className="pb-32 sm:pb-36">
          <h1 className="text-[clamp(2.6rem,11vw,6.5rem)] leading-[0.9]">
            <Link to="/">
              San Silvestre <span className="block text-bengala">Purriega</span>
            </Link>
          </h1>
          <p className="mt-4 text-lg font-medium text-hielo sm:text-2xl">Valle de Polaciones, Cantabria</p>
          {fecha && <p className="text-lg font-medium text-hielo sm:text-2xl">{fechaLarga(fecha)}</p>}
        </div>
        <Mascota className="mb-2 w-28 self-end sm:mb-4 sm:w-60" />
      </div>
    </header>
  );
}

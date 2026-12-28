import { Link } from 'react-router';
import { Mascota } from '../diseno/Mascota.tsx';
import { FormularioAcceso } from './FormularioAcceso.tsx';

export function Acceso({ alEntrar }: { alEntrar: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-noche p-4">
      <title>Entrar · San Silvestre Purriega</title>
      <div className="w-full max-w-md">
        {/* Asoma por detrás de la ficha. */}
        <div className="h-44 overflow-hidden">
          <Mascota className="mx-auto w-52" />
        </div>
        <div className="relative rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
          <h1 className="mb-6 text-3xl">Gestión de la carrera</h1>
          <FormularioAcceso alEntrar={alEntrar} />
        </div>
        <Link
          to="/"
          className="mt-4 flex min-h-11 items-center justify-center font-semibold text-hielo underline-offset-4 hover:underline"
        >
          Ver las clasificaciones
        </Link>
      </div>
    </main>
  );
}

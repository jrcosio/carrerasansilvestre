import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router';
import { Boton, Vacio } from './diseno/componentes.tsx';
import { Clasificacion } from './publico/Clasificacion.tsx';

// La gestión va aparte: quien solo mira la clasificación no la descarga.
const Gestion = lazy(() => import('./gestion/rutas.tsx'));

function Fallo() {
  return (
    <main className="px-4 py-16 text-center">
      <Vacio titulo="La página no se ha podido cargar">Los datos guardados no se han perdido.</Vacio>
      <Boton variante="principal" onClick={() => location.reload()}>
        Volver a cargar
      </Boton>
    </main>
  );
}

export const rutas = createBrowserRouter([
  {
    path: '/gestion/*',
    errorElement: <Fallo />,
    element: (
      <Suspense fallback={<p className="p-8 text-center text-lg">Abriendo la gestión…</p>}>
        <Gestion />
      </Suspense>
    ),
  },
  { path: '/:anio?', Component: Clasificacion, errorElement: <Fallo /> },
  { path: '*', Component: Clasificacion, errorElement: <Fallo /> },
]);

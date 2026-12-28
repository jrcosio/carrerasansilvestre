import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import './diseno/estilos.css';
import { rutas } from './rutas.tsx';

createRoot(document.getElementById('raiz') as HTMLElement).render(
  <StrictMode>
    <RouterProvider router={rutas} />
  </StrictMode>,
);

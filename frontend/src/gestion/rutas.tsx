import type { ComponentType } from 'react';
import { Navigate, useRoutes } from 'react-router';
import type { Vista } from '../datos/almacen.ts';
import { Conflictos } from './Conflictos.tsx';
import { Contrasena } from './Contrasena.tsx';
import { Crono } from './Crono.tsx';
import { Ediciones } from './Ediciones.tsx';
import { Lista } from './Lista.tsx';
import { Marco, useCarrera } from './Marco.tsx';
import { Registro } from './Registro.tsx';

/** Entrega a cada pantalla la edición actual. La clave la reinicia al cambiar de edición. */
function con(Pantalla: ComponentType<{ vista: Vista }>) {
  return function ConVista() {
    const vista = useCarrera();
    return <Pantalla key={vista.edicion.id} vista={vista} />;
  };
}

const PANTALLAS = [
  { index: true, element: <Navigate to="/gestion/registro" replace /> },
  { path: 'registro', Component: con(Registro) },
  { path: 'lista', Component: con(Lista) },
  { path: 'crono', Component: con(Crono) },
  { path: 'conflictos', Component: con(Conflictos) },
  { path: 'ediciones', Component: con(Ediciones) },
  { path: 'contrasena', Component: Contrasena },
  { path: '*', element: <Navigate to="/gestion/registro" replace /> },
];

export default function Gestion() {
  return useRoutes([{ element: <Marco />, children: PANTALLAS }]);
}

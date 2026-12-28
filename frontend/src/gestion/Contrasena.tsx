import { CONTRASENA_MINIMA } from '@ssp/shared/validacion';
import { type FormEvent, useState } from 'react';
import { api } from '../datos/api.ts';
import { avisar } from '../diseno/avisos.tsx';
import { Boton, Campo, Tarjeta } from '../diseno/componentes.tsx';
import { MensajeError } from './MensajeError.tsx';

export function Contrasena() {
  const [error, setError] = useState<string | null>(null);

  async function cambiar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    const datos = new FormData(formulario);
    const [actual, nueva, repetida] = ['actual', 'nueva', 'repetida'].map((n) => String(datos.get(n)));
    if (nueva === undefined || nueva.length < CONTRASENA_MINIMA) {
      return setError(`La contraseña nueva debe tener al menos ${CONTRASENA_MINIMA} caracteres`);
    }
    if (nueva !== repetida) return setError('Las dos contraseñas nuevas no coinciden');
    try {
      await api.cambiarContrasena(actual ?? '', nueva);
      setError(null);
      formulario.reset();
      avisar('Contraseña cambiada');
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se ha podido cambiar');
    }
  }

  return (
    <Tarjeta titulo="Cambiar la contraseña">
      <form onSubmit={cambiar} noValidate className="grid max-w-md gap-4">
        <Campo
          id="actual"
          name="actual"
          etiqueta="Contraseña actual"
          type="password"
          autoComplete="current-password"
        />
        <Campo
          id="nueva"
          name="nueva"
          etiqueta="Contraseña nueva"
          type="password"
          autoComplete="new-password"
        />
        <Campo
          id="repetida"
          name="repetida"
          etiqueta="Repite la nueva"
          type="password"
          autoComplete="new-password"
        />
        <p className="text-pizarra">
          Al menos {CONTRASENA_MINIMA} caracteres. Se cerrará la sesión en los demás dispositivos.
        </p>
        <MensajeError texto={error} />
        <Boton type="submit" variante="principal" className="min-h-14">
          Cambiar contraseña
        </Boton>
      </form>
    </Tarjeta>
  );
}

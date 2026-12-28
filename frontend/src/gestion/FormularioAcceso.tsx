import { type FormEvent, useState } from 'react';
import { api } from '../datos/api.ts';
import { Boton, Campo } from '../diseno/componentes.tsx';
import { MensajeError } from './MensajeError.tsx';

export function FormularioAcceso({ alEntrar }: { alEntrar: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setEnviando(true);
    try {
      await api.entrar(String(datos.get('usuario')), String(datos.get('contrasena')));
      alEntrar();
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se ha podido entrar');
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-4">
      <Campo
        id="usuario"
        name="usuario"
        etiqueta="Usuario"
        autoComplete="username"
        autoCapitalize="none"
        required
      />
      <Campo
        id="contrasena"
        name="contrasena"
        etiqueta="Contraseña"
        type="password"
        autoComplete="current-password"
        required
      />
      <MensajeError texto={error} />
      <Boton type="submit" variante="principal" disabled={enviando} className="min-h-14 text-lg">
        Entrar
      </Boton>
    </form>
  );
}

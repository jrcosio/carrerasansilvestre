import { type FormEvent, useState } from 'react';
import { api } from '../datos/api.ts';
import { actualizarEdiciones, reloj } from '../datos/gestion.ts';
import { Boton, Campo, Tarjeta } from '../diseno/componentes.tsx';
import { MensajeError } from './MensajeError.tsx';

export const anioActual = () => new Date(reloj.ahora()).getFullYear();

export function NuevaEdicion({
  titulo,
  anioSugerido = anioActual(),
  alCrear,
}: {
  titulo: string;
  anioSugerido?: number;
  alCrear?: () => void;
}) {
  const [anio, setAnio] = useState(String(anioSugerido));
  const [fecha, setFecha] = useState(`${anio}-12-31`);
  const [error, setError] = useState<string | null>(null);

  async function crear(e: FormEvent) {
    e.preventDefault();
    try {
      await api.crearEdicion(Number(anio), fecha);
      await actualizarEdiciones();
      setError(null);
      alCrear?.();
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se ha podido crear');
    }
  }

  return (
    <Tarjeta titulo={titulo}>
      <form onSubmit={crear} noValidate className="grid gap-4">
        <div className="grid items-end gap-4 sm:grid-cols-[10rem_14rem_auto] sm:justify-start">
          <Campo
            id="anio"
            etiqueta="Año"
            inputMode="numeric"
            maxLength={4}
            value={anio}
            onChange={(e) => {
              setAnio(e.target.value);
              if (/^\d{4}$/.test(e.target.value)) setFecha(`${e.target.value}-12-31`);
            }}
          />
          <Campo
            id="fecha"
            etiqueta="Fecha"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
          <Boton type="submit" variante="principal" className="min-h-14 px-7">
            Crear edición
          </Boton>
        </div>
        <MensajeError texto={error} />
      </form>
    </Tarjeta>
  );
}

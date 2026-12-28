import { useEffect, useState } from 'react';
import { api, type ClasificacionPublica, type EdicionPublica, ErrorApi } from '../datos/api.ts';

const ABIERTA_MS = 5000;
const CERRADA_MS = 60_000;

export type Directo =
  | { fase: 'cargando' }
  | { fase: 'sin_ediciones' }
  | { fase: 'sin_datos'; anios: EdicionPublica[] }
  | { fase: 'fallo' }
  | { fase: 'lista'; anios: EdicionPublica[]; datos: ClasificacionPublica; alDia: boolean };

/** Mantiene al día la clasificación de un año, o la más reciente si no se indica. */
export function useDirecto(anio: number | null): Directo {
  const [estado, setEstado] = useState<Directo>({ fase: 'cargando' });

  useEffect(() => {
    let vivo = true;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    setEstado({ fase: 'cargando' });

    async function actualizar() {
      clearTimeout(temporizador);
      let espera = ABIERTA_MS;
      try {
        const anios = await api.aniosPublicos();
        const elegido = anio ?? anios[0]?.anio;
        if (elegido === undefined) {
          if (vivo) setEstado({ fase: 'sin_ediciones' });
        } else {
          const datos = await api.clasificacion(elegido);
          if (datos.estado === 'cerrada') espera = CERRADA_MS;
          if (vivo) setEstado({ fase: 'lista', anios, datos, alDia: true });
        }
      } catch (e) {
        if (!vivo) return;
        if (e instanceof ErrorApi && e.http === 404) {
          const anios = await api.aniosPublicos().catch(() => []);
          if (vivo) setEstado(anios.length ? { fase: 'sin_datos', anios } : { fase: 'sin_ediciones' });
        } else {
          setEstado((previo) => (previo.fase === 'lista' ? { ...previo, alDia: false } : { fase: 'fallo' }));
        }
      }
      if (vivo) temporizador = setTimeout(actualizar, espera);
    }

    // Con la página en segundo plano no se consulta; al volver, se actualiza al momento.
    const alCambiar = () => {
      if (document.hidden) clearTimeout(temporizador);
      else void actualizar();
    };
    void actualizar();
    document.addEventListener('visibilitychange', alCambiar);
    window.addEventListener('online', alCambiar);
    return () => {
      vivo = false;
      clearTimeout(temporizador);
      document.removeEventListener('visibilitychange', alCambiar);
      window.removeEventListener('online', alCambiar);
    };
  }, [anio]);

  return estado;
}

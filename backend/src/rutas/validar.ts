import { z } from 'zod';
import { ErrorApp, noEncontrado } from '../errores.ts';

const MENSAJES: Record<string, string> = {
  anio: 'El año debe estar entre 2000 y 2100',
  fecha: 'La fecha no es válida o no es de ese año',
  nueva: 'La contraseña nueva debe tener entre 10 y 200 caracteres',
};

export function validar<T extends z.ZodType>(esquema: T, valor: unknown): z.output<T> {
  const r = esquema.safeParse(valor);
  if (r.success) return r.data;
  const campo = r.error.issues[0]?.path.map(String).at(-1);
  throw new ErrorApp(
    400,
    'datos_no_validos',
    (campo && MENSAJES[campo]) || 'Los datos enviados no son válidos',
    {
      ...(campo ? { campo } : {}),
    },
  );
}

/** Un identificador mal formado equivale a uno que no existe. */
export function idDeRuta(parametros: unknown): string {
  const r = z.object({ id: z.uuid() }).safeParse(parametros);
  if (!r.success) throw noEncontrado();
  return r.data.id;
}

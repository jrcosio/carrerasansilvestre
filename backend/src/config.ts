import { contrasenaNueva } from '@ssp/shared/validacion';
import { z } from 'zod';

const vacioEsNada = (v: unknown) => (v === '' ? undefined : v);

const esquema = z.object({
  DATABASE_URL: z.string({ error: 'falta la dirección de la base de datos' }).min(1),
  ENTORNO: z.enum(['produccion', 'desarrollo', 'prueba']).default('produccion'),
  PUERTO: z.coerce.number({ error: 'debe ser un número' }).int().min(1).max(65535).default(3000),
  /** Direcciones, redes o `loopback`/`uniquelocal` desde las que se acepta X-Forwarded-For. */
  PROXIES_DE_CONFIANZA: z.string().trim().default(''),
  DIR_WEB: z.preprocess(vacioEsNada, z.string().nullable().default(null)),
  ADMIN_USUARIO: z.preprocess(vacioEsNada, z.string().trim().min(1).default('admin')),
  ADMIN_CONTRASENA_INICIAL: z.preprocess(vacioEsNada, contrasenaNueva.optional()),
});

export type Config = ReturnType<typeof leerConfig>;

export function leerConfig(entorno: Record<string, string | undefined>) {
  const r = esquema.safeParse(entorno);
  if (!r.success) {
    // Solo nombre y motivo: los valores pueden ser secretos.
    const fallos = r.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Configuración no válida:\n${fallos.join('\n')}`);
  }
  const v = r.data;
  return {
    urlBd: v.DATABASE_URL,
    entorno: v.ENTORNO,
    puerto: v.PUERTO,
    proxies: v.PROXIES_DE_CONFIANZA || (false as const),
    dirWeb: v.DIR_WEB,
    usuario: v.ADMIN_USUARIO,
    contrasenaInicial: v.ADMIN_CONTRASENA_INICIAL,
  };
}

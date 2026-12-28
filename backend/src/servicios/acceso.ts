import { createHash, randomBytes, type ScryptOptions, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { contrasenaNueva } from '@ssp/shared/validacion';
import { and, eq, gt, lte, ne } from 'drizzle-orm';
import type { BaseDatos } from '../bd/conexion.ts';
import { administrador, sesion } from '../bd/esquema.ts';
import { ErrorApp } from '../errores.ts';

const derivar = promisify<string, Buffer, number, ScryptOptions, Buffer>(scrypt);
const N = 2 ** 15;
const R = 8;
const P = 3;
const MEMORIA_MAXIMA = 64 * 1024 * 1024;

export const DURACION_SESION_MS = 7 * 24 * 60 * 60 * 1000;
const RENOVAR_CADA_MS = 5 * 60 * 1000;
const FALLOS_MAXIMOS = 5;
const BLOQUEO_MS = 15 * 60 * 1000;

export async function cifrar(contrasena: string): Promise<string> {
  const sal = randomBytes(16);
  const clave = await derivar(contrasena.normalize('NFC'), sal, 32, {
    N,
    r: R,
    p: P,
    maxmem: MEMORIA_MAXIMA,
  });
  return ['scrypt', N, R, P, sal.toString('base64url'), clave.toString('base64url')].join('$');
}

export async function comprobar(contrasena: string, guardada: string): Promise<boolean> {
  const [, n, r, p, sal = '', clave = ''] = guardada.split('$');
  const esperada = Buffer.from(clave, 'base64url');
  const obtenida = await derivar(
    contrasena.normalize('NFC'),
    Buffer.from(sal, 'base64url'),
    esperada.length,
    {
      N: Number(n),
      r: Number(r),
      p: Number(p),
      maxmem: MEMORIA_MAXIMA,
    },
  );
  return timingSafeEqual(obtenida, esperada);
}

/** Crea la cuenta la primera vez. Después, la contraseña inicial de la configuración ya no se usa. */
export async function asegurarAdministrador(
  bd: BaseDatos,
  { usuario, contrasenaInicial }: { usuario: string; contrasenaInicial: string | undefined },
) {
  const [cuenta] = await bd.select({ id: administrador.id }).from(administrador);
  if (cuenta) return;
  if (!contrasenaInicial) {
    throw new Error('Falta ADMIN_CONTRASENA_INICIAL para crear la cuenta de administrador');
  }
  await bd
    .insert(administrador)
    .values({ usuario, contrasenaHash: await cifrar(contrasenaInicial) })
    .onConflictDoNothing();
}

export async function restablecerContrasena(bd: BaseDatos, nueva: string) {
  const contrasenaHash = await cifrar(contrasenaNueva.parse(nueva));
  await bd.transaction(async (tx) => {
    const r = await tx.update(administrador).set({ contrasenaHash }).returning({ id: administrador.id });
    if (r.length === 0)
      throw new Error('Todavía no hay cuenta de administrador. Arranca antes la aplicación.');
    await tx.delete(sesion);
  });
}

const resumen = (token: string) => createHash('sha256').update(token).digest('base64url');

export function crearAcceso(bd: BaseDatos, ahora: () => Date) {
  const intentos = new Map<string, { fallos: number; caduca: number }>();

  /** Cuenta el intento antes de comprobarlo, para que los simultáneos no se salten el límite. */
  function anotarIntento(origen: string) {
    const t = ahora().getTime();
    for (const [clave, i] of intentos) if (i.caduca <= t) intentos.delete(clave);
    const previo = intentos.get(origen);
    if (previo && previo.fallos >= FALLOS_MAXIMOS) {
      const segundos = Math.ceil((previo.caduca - t) / 1000);
      const minutos = Math.ceil(segundos / 60);
      throw new ErrorApp(
        429,
        'acceso_bloqueado',
        `Demasiados intentos. Espera ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}.`,
        { cabeceras: { 'retry-after': String(segundos) } },
      );
    }
    intentos.set(origen, { fallos: (previo?.fallos ?? 0) + 1, caduca: t + BLOQUEO_MS });
  }

  async function cuentaActual() {
    const [cuenta] = await bd.select().from(administrador);
    if (!cuenta) throw new Error('No hay cuenta de administrador');
    return cuenta;
  }

  return {
    async entrar(usuario: string, contrasena: string, origen: string): Promise<string> {
      anotarIntento(origen);
      const cuenta = await cuentaActual();
      // Se comprueba siempre la contraseña para no delatar por el tiempo si el usuario existe.
      const correcta = await comprobar(contrasena, cuenta.contrasenaHash);
      if (!correcta || usuario !== cuenta.usuario) {
        throw new ErrorApp(401, 'datos_erroneos', 'El usuario o la contraseña no son correctos');
      }
      intentos.delete(origen);

      const t = ahora();
      const token = randomBytes(32).toString('base64url');
      await bd.delete(sesion).where(lte(sesion.ultimoUsoEn, new Date(t.getTime() - DURACION_SESION_MS)));
      await bd.insert(sesion).values({ tokenHash: resumen(token), creadaEn: t, ultimoUsoEn: t });
      return token;
    },

    /** Devuelve si la sesión vale y si hay que renovar la cookie, o `null` si no vale. */
    async comprobarSesion(token: string | undefined): Promise<{ renovar: boolean } | null> {
      if (!token) return null;
      const t = ahora();
      const tokenHash = resumen(token);
      const [viva] = await bd
        .select()
        .from(sesion)
        .where(
          and(
            eq(sesion.tokenHash, tokenHash),
            gt(sesion.ultimoUsoEn, new Date(t.getTime() - DURACION_SESION_MS)),
          ),
        );
      if (!viva) return null;
      const renovar = t.getTime() - viva.ultimoUsoEn.getTime() >= RENOVAR_CADA_MS;
      if (renovar) await bd.update(sesion).set({ ultimoUsoEn: t }).where(eq(sesion.tokenHash, tokenHash));
      return { renovar };
    },

    async usuario() {
      return (await cuentaActual()).usuario;
    },

    async salir(token: string | undefined) {
      if (token) await bd.delete(sesion).where(eq(sesion.tokenHash, resumen(token)));
    },

    async cambiarContrasena(actual: string, nueva: string, token: string) {
      const cuenta = await cuentaActual();
      if (!(await comprobar(actual, cuenta.contrasenaHash))) {
        throw new ErrorApp(403, 'contrasena_actual', 'La contraseña actual no es correcta', {
          campo: 'actual',
        });
      }
      const contrasenaHash = await cifrar(nueva);
      await bd.transaction(async (tx) => {
        await tx.update(administrador).set({ contrasenaHash });
        await tx.delete(sesion).where(ne(sesion.tokenHash, resumen(token)));
      });
    },
  };
}

export type Acceso = ReturnType<typeof crearAcceso>;

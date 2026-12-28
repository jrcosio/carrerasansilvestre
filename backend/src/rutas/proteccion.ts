import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { ErrorApp } from '../errores.ts';
import { type Acceso, DURACION_SESION_MS } from '../servicios/acceso.ts';

export const COOKIE = 'ssp_sesion';

export const ponerCookie = (respuesta: FastifyReply, token: string, segura: boolean) =>
  respuesta.setCookie(COOKIE, token, {
    path: '/',
    httpOnly: true,
    secure: segura,
    sameSite: 'strict',
    maxAge: DURACION_SESION_MS / 1000,
  });

/** Ninguna petición que cambie datos se acepta desde otro sitio web. */
export function exigirMismoOrigen(app: FastifyInstance) {
  app.addHook('onRequest', async (peticion: FastifyRequest) => {
    if (peticion.method === 'GET' || peticion.method === 'HEAD') return;
    const origen = peticion.headers.origin;
    if (!origen || !URL.canParse(origen) || new URL(origen).host !== peticion.host) {
      throw new ErrorApp(403, 'origen_no_permitido', 'Petición no permitida desde otro sitio');
    }
  });
}

export function exigirSesion(app: FastifyInstance, acceso: Acceso, segura: boolean) {
  app.addHook('onRequest', async (peticion, respuesta) => {
    const token = peticion.cookies[COOKIE];
    const sesion = await acceso.comprobarSesion(token);
    if (!sesion || !token) throw new ErrorApp(401, 'sin_sesion', 'Entra con tu usuario y contraseña');
    if (sesion.renovar) ponerCookie(respuesta, token, segura);
  });
}

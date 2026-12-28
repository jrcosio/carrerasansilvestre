import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ErrorApp } from '../errores.ts';
import type { Acceso } from '../servicios/acceso.ts';
import { COOKIE, ponerCookie } from './proteccion.ts';
import { validar } from './validar.ts';

const credenciales = z.object({ usuario: z.string().max(200), contrasena: z.string().max(200) });

export function rutasSesion(app: FastifyInstance, { acceso, segura }: { acceso: Acceso; segura: boolean }) {
  app.post('/api/sesion', async (peticion, respuesta) => {
    const { usuario, contrasena } = validar(credenciales, peticion.body);
    const token = await acceso.entrar(usuario.trim(), contrasena, peticion.ip);
    ponerCookie(respuesta, token, segura);
    return respuesta.code(204).send();
  });

  app.get('/api/sesion', async (peticion) => {
    if (!(await acceso.comprobarSesion(peticion.cookies[COOKIE]))) {
      throw new ErrorApp(401, 'sin_sesion', 'Entra con tu usuario y contraseña');
    }
    return { usuario: await acceso.usuario() };
  });

  app.delete('/api/sesion', async (peticion, respuesta) => {
    await acceso.salir(peticion.cookies[COOKIE]);
    respuesta.clearCookie(COOKIE, { path: '/' });
    return respuesta.code(204).send();
  });
}

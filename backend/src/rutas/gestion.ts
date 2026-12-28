import { esquemaEnvio, esquemaResolucion } from '@ssp/shared/cambios';
import { contrasenaNueva, estadoEdicion, nuevaEdicion } from '@ssp/shared/validacion';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Acceso } from '../servicios/acceso.ts';
import type { crearEdiciones } from '../servicios/ediciones.ts';
import type { crearSincronizacion } from '../servicios/sincronizacion.ts';
import { COOKIE, exigirSesion } from './proteccion.ts';
import { idDeRuta, validar } from './validar.ts';

const cambioContrasena = z.object({ actual: z.string().max(200), nueva: contrasenaNueva });

type Opciones = {
  acceso: Acceso;
  ediciones: ReturnType<typeof crearEdiciones>;
  sincronizacion: ReturnType<typeof crearSincronizacion>;
  ahora: () => Date;
  segura: boolean;
};

export async function rutasGestion(
  app: FastifyInstance,
  { acceso, ediciones, sincronizacion, ahora, segura }: Opciones,
) {
  exigirSesion(app, acceso, segura);

  app.get('/hora', async (_, respuesta) => {
    respuesta.header('cache-control', 'no-store');
    return { ahora: ahora().toISOString() };
  });

  app.get('/ediciones', async () => ediciones.listar());

  app.post('/ediciones', async (peticion, respuesta) => {
    const nueva = await ediciones.crear(validar(nuevaEdicion, peticion.body));
    return respuesta.code(201).send(nueva);
  });

  app.put('/ediciones/:id/estado', async (peticion) => {
    const id = idDeRuta(peticion.params);
    const { estado } = validar(z.object({ estado: estadoEdicion }), peticion.body);
    return ediciones.cambiarEstado(id, estado);
  });

  app.get('/ediciones/:id', async (peticion, respuesta) => {
    const estado = await sincronizacion.estado(idDeRuta(peticion.params));
    const etiqueta = `W/"${estado.edicion.version}"`;
    respuesta.header('etag', etiqueta);
    if (peticion.headers['if-none-match'] === etiqueta) return respuesta.code(304).send();
    return estado;
  });

  app.post('/ediciones/:id/cambios', async (peticion) => {
    const id = idDeRuta(peticion.params);
    return sincronizacion.aplicar(id, validar(esquemaEnvio, peticion.body).cambios);
  });

  app.post('/conflictos/:id/resolucion', async (peticion) => {
    const id = idDeRuta(peticion.params);
    return sincronizacion.resolver(id, validar(esquemaResolucion, peticion.body));
  });

  app.put('/contrasena', async (peticion, respuesta) => {
    const { actual, nueva } = validar(cambioContrasena, peticion.body);
    await acceso.cambiarContrasena(actual, nueva, peticion.cookies[COOKIE] as string);
    return respuesta.code(204).send();
  });
}

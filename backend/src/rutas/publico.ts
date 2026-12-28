import type { FastifyInstance } from 'fastify';
import { noEncontrado } from '../errores.ts';
import type { crearClasificacion } from '../servicios/clasificacion.ts';

export function rutasPublicas(
  app: FastifyInstance,
  { clasificacion }: { clasificacion: ReturnType<typeof crearClasificacion> },
) {
  app.get('/api/publico/ediciones', async () => clasificacion.anios());

  app.get<{ Params: { anio: string } }>(
    '/api/publico/ediciones/:anio/clasificacion',
    async (peticion, respuesta) => {
      const { anio } = peticion.params;
      if (!/^\d{4}$/.test(anio)) throw noEncontrado('Ese año no existe');
      const { etiqueta, cuerpo } = await clasificacion.deAnio(Number(anio));
      respuesta.header('etag', etiqueta);
      if (peticion.headers['if-none-match'] === etiqueta) return respuesta.code(304).send();
      return respuesta.type('application/json; charset=utf-8').send(cuerpo);
    },
  );
}

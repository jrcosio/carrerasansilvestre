import { sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { BaseDatos } from '../bd/conexion.ts';

export function rutasSalud(app: FastifyInstance, { bd }: { bd: BaseDatos }) {
  app.get('/api/salud', { logLevel: 'warn' }, async (_, respuesta) => {
    try {
      await bd.execute(sql`select 1`);
      return { estado: 'bien' };
    } catch {
      return respuesta.code(503).send({ estado: 'sin_base_de_datos' });
    }
  });
}

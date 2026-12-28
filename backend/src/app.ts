import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import estaticos from '@fastify/static';
import Fastify, { type FastifyError, type FastifyServerOptions } from 'fastify';
import type { BaseDatos } from './bd/conexion.ts';
import type { Config } from './config.ts';
import { ErrorApp, noEncontrado } from './errores.ts';
import { rutasGestion } from './rutas/gestion.ts';
import { exigirMismoOrigen } from './rutas/proteccion.ts';
import { rutasPublicas } from './rutas/publico.ts';
import { rutasSalud } from './rutas/salud.ts';
import { rutasSesion } from './rutas/sesion.ts';
import { crearAcceso } from './servicios/acceso.ts';
import { crearClasificacion } from './servicios/clasificacion.ts';
import { crearEdiciones } from './servicios/ediciones.ts';
import { crearSincronizacion } from './servicios/sincronizacion.ts';

declare module 'fastify' {
  interface FastifyInstance {
    rutas: { metodo: string; url: string }[];
  }
}

type Dependencias = {
  bd: BaseDatos;
  config: Pick<Config, 'entorno' | 'proxies' | 'dirWeb'>;
  ahora?: () => Date;
  logger?: FastifyServerOptions['logger'];
};

export async function crearApp({ bd, config, ahora = () => new Date(), logger = false }: Dependencias) {
  const produccion = config.entorno === 'produccion';
  const app = Fastify({ logger, trustProxy: config.proxies });

  app.decorate('rutas', []);
  app.addHook('onRoute', (r) => {
    for (const metodo of [r.method].flat()) app.rutas.push({ metodo, url: r.url });
  });

  // Solo se acepta JSON: un formulario de otra web no puede enviar datos.
  app.removeContentTypeParser('text/plain');

  app.setErrorHandler((error: FastifyError | ErrorApp, peticion, respuesta) => {
    if (error instanceof ErrorApp) {
      return respuesta.code(error.http).headers(error.cabeceras).send(error.cuerpo());
    }
    if (error.statusCode && error.statusCode < 500) {
      const e = new ErrorApp(error.statusCode, 'peticion_no_valida', 'La petición no es válida');
      return respuesta.code(e.http).send(e.cuerpo());
    }
    // El mensaje de la base de datos puede incluir los datos enviados: se registra solo su causa.
    const causa = error.cause instanceof Error ? error.cause.message : error.name;
    peticion.log.error({ causa, donde: error.stack?.split('\n').slice(-6) }, 'error interno');
    const e = new ErrorApp(500, 'error_interno', 'Algo ha fallado en el servidor. Inténtalo de nuevo.');
    return respuesta.code(500).send(e.cuerpo());
  });

  await app.register(helmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    strictTransportSecurity: produccion ? { maxAge: 31_536_000, includeSubDomains: false } : false,
  });
  await app.register(cookie);
  exigirMismoOrigen(app);
  app.addHook('onSend', async (peticion, respuesta) => {
    if (peticion.url.startsWith('/api/') && !respuesta.hasHeader('cache-control')) {
      respuesta.header('cache-control', 'no-cache');
    }
  });

  const acceso = crearAcceso(bd, ahora);
  rutasSalud(app, { bd });
  rutasPublicas(app, { clasificacion: crearClasificacion(bd) });
  rutasSesion(app, { acceso, segura: produccion });
  await app.register(rutasGestion, {
    prefix: '/api/gestion',
    acceso,
    ediciones: crearEdiciones(bd),
    sincronizacion: crearSincronizacion(bd, ahora),
    ahora,
    segura: produccion,
  });

  if (config.dirWeb) {
    await app.register(estaticos, {
      root: config.dirWeb,
      cacheControl: false,
      setHeaders: (respuesta, ruta) => {
        // Los ficheros de assets/ llevan un resumen en el nombre: si cambian, cambia su dirección.
        const fijo = ruta.includes('/assets/');
        respuesta.header('cache-control', fijo ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    });
  }

  app.setNotFoundHandler((peticion, respuesta) => {
    const pagina = peticion.method === 'GET' && !peticion.url.startsWith('/api/');
    if (config.dirWeb && pagina && !/\.\w+$/.test(peticion.url.split('?')[0] ?? '')) {
      return respuesta.sendFile('index.html');
    }
    return respuesta.code(404).send(noEncontrado().cuerpo());
  });

  await app.ready();
  return app;
}

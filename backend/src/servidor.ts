import { crearApp } from './app.ts';
import { conectar, migrar } from './bd/conexion.ts';
import { leerConfig } from './config.ts';
import { asegurarAdministrador } from './servicios/acceso.ts';

async function arrancar() {
  const config = leerConfig(process.env);
  const { bd, cerrar } = conectar(config.urlBd, (e) => console.error('Conexión perdida:', e.message));
  await migrar(bd);
  await asegurarAdministrador(bd, config);

  const app = await crearApp({
    bd,
    config,
    logger: {
      level: config.entorno === 'prueba' ? 'error' : 'info',
      // Sin direcciones IP ni cabeceras: no hacen falta y son datos personales.
      serializers: { req: (r) => ({ metodo: r.method, url: r.url }) },
    },
  });
  await app.listen({ host: '0.0.0.0', port: config.puerto });

  for (const senal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(senal, async () => {
      await app.close();
      await cerrar();
      process.exit(0);
    });
  }
}

arrancar().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

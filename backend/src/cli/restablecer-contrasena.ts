import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { contrasenaNueva } from '@ssp/shared/validacion';
import { conectar } from '../bd/conexion.ts';
import { leerConfig } from '../config.ts';
import { restablecerContrasena } from '../servicios/acceso.ts';

/** Pide la contraseña sin mostrarla ni admitirla como argumento, para que no quede en el historial. */
async function preguntar(): Promise<string> {
  const muda = new Writable({ write: (_trozo, _codificacion, listo) => listo() });
  const entrada = createInterface({ input: process.stdin, output: muda, terminal: process.stdin.isTTY });
  process.stdout.write('Contraseña nueva (no se verá al escribirla): ');
  const respuesta = await entrada.question('');
  entrada.close();
  process.stdout.write('\n');
  return respuesta;
}

const { bd, cerrar } = conectar(leerConfig(process.env).urlBd);
try {
  const nueva = await preguntar();
  if (!contrasenaNueva.safeParse(nueva).success) {
    throw new Error('Debe tener entre 10 y 200 caracteres. No se ha cambiado nada.');
  }
  await restablecerContrasena(bd, nueva);
  console.log('Contraseña cambiada. Se han cerrado todas las sesiones.');
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await cerrar();
}

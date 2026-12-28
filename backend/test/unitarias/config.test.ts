import { describe, expect, it } from 'vitest';
import { leerConfig } from '../../src/config.ts';

const BASE = { DATABASE_URL: 'postgres://x', ENTORNO: 'produccion' };

describe('leerConfig', () => {
  it('aplica los valores por defecto', () => {
    expect(leerConfig(BASE)).toMatchObject({
      entorno: 'produccion',
      puerto: 3000,
      proxies: false,
      usuario: 'admin',
    });
  });

  it('dice qué falta', () => {
    expect(() => leerConfig({})).toThrow(/DATABASE_URL/);
    expect(() => leerConfig({ ...BASE, PUERTO: 'abc' })).toThrow(/PUERTO/);
  });

  it('no incluye el valor de los secretos en el error', () => {
    expect(() => leerConfig({ ...BASE, ADMIN_CONTRASENA_INICIAL: 'corta' })).toThrow(
      /ADMIN_CONTRASENA_INICIAL/,
    );
    expect(() => leerConfig({ ...BASE, ADMIN_CONTRASENA_INICIAL: 'corta' })).not.toThrow(/corta/);
  });
});

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { CONTRASENA, DIA, servidorDePrueba } from './ayuda.ts';

const s = servidorDePrueba();
const desde = (ip: string) => ({ 'x-forwarded-for': ip });

describe('entrada', () => {
  it('entra con los datos correctos y protege la cookie', async () => {
    const { codigo, cookie, respuesta } = await s.entrar();
    expect(codigo).toBe(204);
    expect(cookie).toMatch(/^ssp_sesion=.{40,}/);
    const cabecera = String(respuesta.headers['set-cookie']);
    expect(cabecera).toContain('HttpOnly');
    expect(cabecera).toContain('SameSite=Strict');
    expect(cabecera).toContain('Path=/');
    const quien = await s.pedir('GET', '/api/sesion', undefined, { cookie });
    expect(quien.json()).toEqual({ usuario: 'admin' });
  });

  it('da el mismo error si falla el usuario o la contraseña', async () => {
    const malUsuario = await s.pedir('POST', '/api/sesion', { usuario: 'otro', contrasena: CONTRASENA });
    const malContrasena = await s.pedir('POST', '/api/sesion', {
      usuario: 'admin',
      contrasena: 'no-es-esta',
    });
    expect(malUsuario.statusCode).toBe(401);
    expect(malContrasena.statusCode).toBe(401);
    expect(malUsuario.json()).toEqual(malContrasena.json());
    await s.entrar();
  });

  it('no guarda en claro ni la contraseña ni la sesión', async () => {
    const { cookie } = await s.entrar();
    const r = await s.bd.execute(
      sql`select (select contrasena_hash from administrador) as hash, (select string_agg(token_hash, ',') from sesion) as sesiones`,
    );
    expect(r.rows[0]?.hash).toMatch(/^scrypt\$/);
    expect(r.rows[0]?.hash).not.toContain(CONTRASENA);
    expect(r.rows[0]?.sesiones).not.toContain(cookie.split('=')[1]);
  });
});

describe('bloqueo por intentos', () => {
  it('bloquea 15 minutos solo ese origen tras 5 fallos seguidos', async () => {
    for (let i = 0; i < 5; i++) expect((await s.entrar('mala', desde('10.0.0.1'))).codigo).toBe(401);
    const bloqueado = await s.entrar(CONTRASENA, desde('10.0.0.1'));
    expect(bloqueado.codigo).toBe(429);
    expect(bloqueado.respuesta.headers['retry-after']).toBe('900');
    expect((await s.entrar(CONTRASENA, desde('10.0.0.2'))).codigo).toBe(204);

    const antes = s.ahora;
    s.ahora = new Date(antes.getTime() + 15 * 60_000 - 1000);
    expect((await s.entrar(CONTRASENA, desde('10.0.0.1'))).codigo).toBe(429);
    s.ahora = new Date(antes.getTime() + 15 * 60_000);
    expect((await s.entrar(CONTRASENA, desde('10.0.0.1'))).codigo).toBe(204);
  });

  it('un acierto pone a cero la cuenta', async () => {
    for (let i = 0; i < 4; i++) await s.entrar('mala', desde('10.0.0.3'));
    expect((await s.entrar(CONTRASENA, desde('10.0.0.3'))).codigo).toBe(204);
    for (let i = 0; i < 4; i++) await s.entrar('mala', desde('10.0.0.3'));
    expect((await s.entrar(CONTRASENA, desde('10.0.0.3'))).codigo).toBe(204);
  });

  it('cuenta también los intentos simultáneos', async () => {
    const codigos = await Promise.all(
      Array.from({ length: 12 }, () => s.entrar('mala', desde('10.0.0.4')).then((r) => r.codigo)),
    );
    expect(codigos.filter((c) => c === 401)).toHaveLength(5);
    expect(codigos.filter((c) => c === 429)).toHaveLength(7);
  });
});

it('no se fía de la dirección que envía quien no es un proxy de confianza', async () => {
  const intentar = (ip: string, contrasena: string) =>
    s.app.inject({
      method: 'POST',
      url: '/api/sesion',
      remoteAddress: '203.0.113.7',
      headers: { host: 'carrera.test', origin: 'http://carrera.test', 'x-forwarded-for': ip },
      payload: { usuario: 'admin', contrasena },
    });
  for (let i = 0; i < 5; i++) await intentar(`10.1.0.${i}`, 'mala');
  expect((await intentar('10.1.0.99', CONTRASENA)).statusCode).toBe(429);
  expect((await s.entrar(CONTRASENA, desde('10.0.0.9'))).codigo).toBe(204);
});

describe('duración y cierre', () => {
  const sigue = async (cookie: string) =>
    (await s.pedir('GET', '/api/sesion', undefined, { cookie })).statusCode;

  it('dura 7 días desde el último uso', async () => {
    const { cookie } = await s.entrar();
    const inicio = s.ahora.getTime();
    s.ahora = new Date(inicio + 6 * DIA);
    expect(await sigue(cookie)).toBe(200);
    s.ahora = new Date(inicio + 12 * DIA);
    expect(await sigue(cookie)).toBe(200);
    s.ahora = new Date(inicio + 19 * DIA + 1);
    expect(await sigue(cookie)).toBe(401);
    s.ahora = new Date(inicio);
  });

  it('se cierra en el servidor, no solo en el navegador', async () => {
    const { cookie } = await s.entrar();
    expect((await s.pedir('DELETE', '/api/sesion', undefined, { cookie })).statusCode).toBe(204);
    expect(await sigue(cookie)).toBe(401);
  });
});

import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { atleta, cambio, servidorDePrueba } from './ayuda.ts';

const s = servidorDePrueba();

describe('ediciones', () => {
  it('crea una por año y las lista de la más reciente a la más antigua', async () => {
    await s.crearEdicion(2024);
    await s.crearEdicion(2025);
    const repetida = await s.pedir('POST', '/api/gestion/ediciones', { anio: 2025, fecha: '2025-12-31' });
    expect(repetida.statusCode).toBe(409);
    expect(repetida.json().error.codigo).toBe('anio_repetido');
    const lista = (await s.pedir('GET', '/api/gestion/ediciones')).json();
    expect(lista.map((e: { anio: number }) => e.anio)).toEqual([2025, 2024]);
  });

  it('rechaza una fecha de otro año', async () => {
    const r = await s.pedir('POST', '/api/gestion/ediciones', { anio: 2026, fecha: '2025-12-31' });
    expect(r.statusCode).toBe(400);
    expect(r.json().error.campo).toBe('fecha');
  });

  it('responde 404 si no existe', async () => {
    expect((await s.pedir('GET', `/api/gestion/ediciones/${randomUUID()}`)).statusCode).toBe(404);
  });
});

describe('cambios de participantes', () => {
  it('inscribe, edita y borra', async () => {
    const id = await s.crearEdicion(2001);
    const ana = atleta(0, 'Ana Señas Peña', 'F');
    const luis = atleta(2);
    const r = await s.enviar(id, cambio('participante.crear', ana), cambio('participante.crear', luis));
    expect(r.resultados.map((x) => x.estado)).toEqual(['aplicado', 'aplicado']);
    expect(r.participantes).toHaveLength(2);

    await s.enviar(
      id,
      cambio('participante.editar', { ...ana, dorsal: 7, nombre: 'Ana "La Purriega"; Peña' }),
      cambio('participante.borrar', { participanteId: luis.participanteId }),
    );
    expect((await s.estado(id)).participantes).toEqual([
      { id: ana.participanteId, dorsal: 7, nombre: 'Ana "La Purriega"; Peña', categoria: 'F' },
    ]);
  });

  it('intercambia dorsales dentro de un mismo envío', async () => {
    const id = await s.crearEdicion(2002);
    const [a, b] = [atleta(1), atleta(2)];
    const r = await s.enviar(
      id,
      cambio('participante.crear', a),
      cambio('participante.crear', b),
      cambio('participante.editar', { ...a, dorsal: 3 }),
      cambio('participante.editar', { ...b, dorsal: 1 }),
      cambio('participante.editar', { ...a, dorsal: 2 }),
    );
    expect(r.resultados.every((x) => x.estado === 'aplicado')).toBe(true);
    const dorsales = Object.fromEntries(r.participantes.map((p) => [p.id, p.dorsal]));
    expect(dorsales).toEqual({ [a.participanteId]: 2, [b.participanteId]: 1 });
  });

  it('reenviar un cambio no lo aplica dos veces', async () => {
    const id = await s.crearEdicion(2003);
    const crear = cambio('participante.crear', atleta(1));
    const primera = await s.enviar(id, crear);
    const segunda = await s.enviar(id, crear, crear);
    expect(segunda.resultados).toEqual([primera.resultados[0], primera.resultados[0]]);
    expect(segunda.participantes).toHaveLength(1);
    expect(segunda.edicion.version).toBe(primera.edicion.version);
  });

  it('dos envíos simultáneos del mismo cambio cuentan como uno', async () => {
    const id = await s.crearEdicion(2004);
    const crear = cambio('participante.crear', atleta(1));
    const r = await Promise.all(Array.from({ length: 5 }, () => s.enviar(id, crear)));
    expect(r.every((x) => x.resultados[0]?.estado === 'aplicado')).toBe(true);
    const final = await s.estado(id);
    expect(final.participantes).toHaveLength(1);
    expect(final.edicion.version).toBe(1);
  });

  it('rechaza un envío mal formado sin aplicar nada', async () => {
    const id = await s.crearEdicion(2005);
    const malo = { ...cambio('participante.crear', atleta(2)), datos: { ...atleta(2), nombre: ' ' } };
    const r = await s.pedir('POST', `/api/gestion/ediciones/${id}/cambios`, {
      cambios: [cambio('participante.crear', atleta(1)), malo],
    });
    expect(r.statusCode).toBe(400);
    expect((await s.estado(id)).participantes).toEqual([]);
    const vacio = await s.pedir('POST', `/api/gestion/ediciones/${id}/cambios`, { cambios: [] });
    expect(vacio.statusCode).toBe(400);
  });

  it('responde 304 si no hay cambios', async () => {
    const id = await s.crearEdicion(2006);
    const primera = await s.pedir('GET', `/api/gestion/ediciones/${id}`);
    const etiqueta = String(primera.headers.etag);
    const url = `/api/gestion/ediciones/${id}`;
    expect((await s.pedir('GET', url, undefined, { 'if-none-match': etiqueta })).statusCode).toBe(304);
    await s.enviar(id, cambio('participante.crear', atleta(1)));
    expect((await s.pedir('GET', url, undefined, { 'if-none-match': etiqueta })).statusCode).toBe(200);
  });
});

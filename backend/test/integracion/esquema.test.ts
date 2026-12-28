import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { migrar } from '../../src/bd/conexion.ts';
import { administrador, cambio, edicion, llegada, participante } from '../../src/bd/esquema.ts';
import { servidorDePrueba } from './ayuda.ts';

const s = servidorDePrueba();
const nueva = (anio: number) => ({ id: randomUUID(), anio, fecha: `${anio}-12-31` });
const falla = (consulta: Promise<unknown>) => expect(consulta).rejects.toThrow();

it('se puede migrar dos veces sin cambios', async () => {
  await migrar(s.bd);
  const r = await s.bd.execute(sql`select count(*)::int as n from edicion`);
  expect(r.rows[0]?.n).toBe(0);
});

it('protege las ediciones', async () => {
  await s.bd.insert(edicion).values(nueva(2010));
  await falla(s.bd.insert(edicion).values(nueva(2010)));
  await falla(s.bd.insert(edicion).values(nueva(1999)));
  await falla(s.bd.insert(edicion).values({ ...nueva(2011), fecha: '2012-01-01' }));
  await falla(s.bd.insert(edicion).values({ ...nueva(2011), cronoEstado: 'en_marcha' }));
  await falla(s.bd.insert(edicion).values({ ...nueva(2011), cronoAcumuladoMs: 5 }));
});

it('protege participantes y llegadas', async () => {
  const e = nueva(2012);
  const otra = nueva(2013);
  await s.bd.insert(edicion).values([e, otra]);
  const p = { id: randomUUID(), edicionId: e.id, dorsal: 0, nombre: 'Ana', categoria: 'F' as const };
  await s.bd.insert(participante).values(p);
  await s.bd.insert(participante).values({ ...p, id: randomUUID(), edicionId: otra.id });

  const otro = { ...p, id: randomUUID() };
  await falla(s.bd.insert(participante).values(otro));
  await falla(s.bd.insert(participante).values({ ...otro, dorsal: -1 }));
  await falla(s.bd.insert(participante).values({ ...otro, dorsal: 100_000 }));
  await falla(s.bd.insert(participante).values({ ...otro, dorsal: 5, nombre: '  ' }));
  await falla(s.bd.insert(participante).values({ ...otro, dorsal: 5, nombre: 'a'.repeat(121) }));
  await falla(s.bd.insert(participante).values({ ...otro, dorsal: 5, categoria: 'X' as 'M' }));

  const l = { id: randomUUID(), participanteId: p.id, tiempoMs: 1, registradaEn: s.ahora };
  await falla(s.bd.insert(llegada).values({ ...l, tiempoMs: -1 }));
  await s.bd.insert(llegada).values(l);
  await falla(s.bd.insert(llegada).values({ ...l, id: randomUUID() }));
  await s.bd.delete(participante);
  expect(await s.bd.select().from(llegada)).toEqual([]);
});

it('protege los cambios y la cuenta única', async () => {
  const e = nueva(2014);
  await s.bd.insert(edicion).values(e);
  const c = {
    edicionId: e.id,
    dispositivoId: randomUUID(),
    tipo: 'crono.reiniciar' as const,
    datos: {},
    hechoEn: s.ahora,
    recibidoEn: s.ahora,
  };
  await falla(s.bd.insert(cambio).values({ ...c, id: randomUUID(), estado: 'conflicto' }));
  await falla(
    s.bd.insert(cambio).values({ ...c, id: randomUUID(), estado: 'aplicado', motivo: 'dorsal_duplicado' }),
  );
  await falla(
    s.bd.insert(cambio).values({ ...c, id: randomUUID(), estado: 'aplicado', tipo: 'otro' as never }),
  );
  await falla(s.bd.insert(administrador).values({ id: 2, contrasenaHash: 'x' }));
});

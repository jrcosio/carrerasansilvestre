import type { Cambio, Motivo } from '@ssp/shared/cambios';
import { sql } from 'drizzle-orm';
import {
  bigint,
  bigserial,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

const instante = (nombre: string) => timestamp(nombre, { withTimezone: true, precision: 3 });

export const edicion = pgTable(
  'edicion',
  {
    id: uuid().primaryKey(),
    anio: integer().notNull().unique(),
    fecha: date({ mode: 'string' }).notNull(),
    estado: text({ enum: ['abierta', 'cerrada'] })
      .notNull()
      .default('abierta'),
    cronoEstado: text('crono_estado', { enum: ['detenido', 'en_marcha', 'pausado'] })
      .notNull()
      .default('detenido'),
    cronoId: uuid('crono_id'),
    cronoIniciadoEn: instante('crono_iniciado_en'),
    cronoAcumuladoMs: bigint('crono_acumulado_ms', { mode: 'number' }).notNull().default(0),
    version: integer().notNull().default(0),
  },
  (t) => [
    check('edicion_anio', sql`${t.anio} between 2000 and 2100`),
    check('edicion_fecha', sql`extract(year from ${t.fecha}) = ${t.anio}`),
    check('edicion_estado', sql`${t.estado} in ('abierta', 'cerrada')`),
    check(
      'edicion_crono',
      sql`${t.cronoAcumuladoMs} >= 0 and (
        (${t.cronoEstado} = 'detenido' and ${t.cronoId} is null and ${t.cronoIniciadoEn} is null and ${t.cronoAcumuladoMs} = 0)
        or (${t.cronoEstado} = 'en_marcha' and ${t.cronoId} is not null and ${t.cronoIniciadoEn} is not null)
        or (${t.cronoEstado} = 'pausado' and ${t.cronoId} is not null and ${t.cronoIniciadoEn} is null)
      )`,
    ),
  ],
);

export const participante = pgTable(
  'participante',
  {
    id: uuid().primaryKey(),
    edicionId: uuid('edicion_id')
      .notNull()
      .references(() => edicion.id),
    dorsal: integer().notNull(),
    nombre: text().notNull(),
    categoria: text({ enum: ['M', 'F'] }).notNull(),
  },
  (t) => [
    unique('participante_dorsal_unico').on(t.edicionId, t.dorsal),
    check('participante_dorsal', sql`${t.dorsal} between 0 and 99999`),
    check('participante_nombre', sql`char_length(btrim(${t.nombre})) between 1 and 120`),
    check('participante_categoria', sql`${t.categoria} in ('M', 'F')`),
  ],
);

export const llegada = pgTable(
  'llegada',
  {
    id: uuid().primaryKey(),
    participanteId: uuid('participante_id')
      .notNull()
      .unique()
      .references(() => participante.id, { onDelete: 'cascade' }),
    tiempoMs: bigint('tiempo_ms', { mode: 'number' }).notNull(),
    registradaEn: instante('registrada_en').notNull(),
  },
  (t) => [check('llegada_tiempo', sql`${t.tiempoMs} >= 0`)],
);

export const cambio = pgTable(
  'cambio',
  {
    id: uuid().primaryKey(),
    orden: bigserial({ mode: 'number' }).notNull(),
    edicionId: uuid('edicion_id')
      .notNull()
      .references(() => edicion.id),
    dispositivoId: uuid('dispositivo_id').notNull(),
    tipo: text().$type<Cambio['tipo']>().notNull(),
    datos: jsonb().$type<Cambio['datos']>().notNull(),
    hechoEn: instante('hecho_en').notNull(),
    recibidoEn: instante('recibido_en').notNull(),
    estado: text({ enum: ['aplicado', 'conflicto', 'descartado'] }).notNull(),
    motivo: text().$type<Motivo>(),
  },
  (t) => [
    check(
      'cambio_tipo',
      sql`${t.tipo} in ('participante.crear', 'participante.editar', 'participante.borrar', 'crono.iniciar', 'crono.pausar', 'crono.reiniciar', 'llegada.registrar', 'llegada.borrar')`,
    ),
    check(
      'cambio_estado',
      sql`(${t.estado} = 'conflicto' and ${t.motivo} is not null) or (${t.estado} = 'aplicado' and ${t.motivo} is null) or ${t.estado} = 'descartado'`,
    ),
    index('cambio_conflictos').on(t.edicionId, t.orden).where(sql`${t.estado} = 'conflicto'`),
  ],
);

export const administrador = pgTable(
  'administrador',
  {
    id: integer().primaryKey().default(1),
    usuario: text().notNull().default('admin'),
    contrasenaHash: text('contrasena_hash').notNull(),
  },
  (t) => [check('administrador_unico', sql`${t.id} = 1`)],
);

export const sesion = pgTable('sesion', {
  tokenHash: text('token_hash').primaryKey(),
  creadaEn: instante('creada_en').notNull(),
  ultimoUsoEn: instante('ultimo_uso_en').notNull(),
});

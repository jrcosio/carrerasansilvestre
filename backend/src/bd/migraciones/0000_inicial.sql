CREATE TABLE "administrador" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"usuario" text DEFAULT 'admin' NOT NULL,
	"contrasena_hash" text NOT NULL,
	CONSTRAINT "administrador_unico" CHECK ("administrador"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "cambio" (
	"id" uuid PRIMARY KEY NOT NULL,
	"orden" bigserial NOT NULL,
	"edicion_id" uuid NOT NULL,
	"dispositivo_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"datos" jsonb NOT NULL,
	"hecho_en" timestamp (3) with time zone NOT NULL,
	"recibido_en" timestamp (3) with time zone NOT NULL,
	"estado" text NOT NULL,
	"motivo" text,
	CONSTRAINT "cambio_tipo" CHECK ("cambio"."tipo" in ('participante.crear', 'participante.editar', 'participante.borrar', 'crono.iniciar', 'crono.pausar', 'crono.reiniciar', 'llegada.registrar', 'llegada.borrar')),
	CONSTRAINT "cambio_estado" CHECK (("cambio"."estado" = 'conflicto' and "cambio"."motivo" is not null) or ("cambio"."estado" = 'aplicado' and "cambio"."motivo" is null) or "cambio"."estado" = 'descartado')
);
--> statement-breakpoint
CREATE TABLE "edicion" (
	"id" uuid PRIMARY KEY NOT NULL,
	"anio" integer NOT NULL,
	"fecha" date NOT NULL,
	"estado" text DEFAULT 'abierta' NOT NULL,
	"crono_estado" text DEFAULT 'detenido' NOT NULL,
	"crono_id" uuid,
	"crono_iniciado_en" timestamp (3) with time zone,
	"crono_acumulado_ms" bigint DEFAULT 0 NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "edicion_anio_unique" UNIQUE("anio"),
	CONSTRAINT "edicion_anio" CHECK ("edicion"."anio" between 2000 and 2100),
	CONSTRAINT "edicion_fecha" CHECK (extract(year from "edicion"."fecha") = "edicion"."anio"),
	CONSTRAINT "edicion_estado" CHECK ("edicion"."estado" in ('abierta', 'cerrada')),
	CONSTRAINT "edicion_crono" CHECK ("edicion"."crono_acumulado_ms" >= 0 and (
        ("edicion"."crono_estado" = 'detenido' and "edicion"."crono_id" is null and "edicion"."crono_iniciado_en" is null and "edicion"."crono_acumulado_ms" = 0)
        or ("edicion"."crono_estado" = 'en_marcha' and "edicion"."crono_id" is not null and "edicion"."crono_iniciado_en" is not null)
        or ("edicion"."crono_estado" = 'pausado' and "edicion"."crono_id" is not null and "edicion"."crono_iniciado_en" is null)
      ))
);
--> statement-breakpoint
CREATE TABLE "llegada" (
	"id" uuid PRIMARY KEY NOT NULL,
	"participante_id" uuid NOT NULL,
	"tiempo_ms" bigint NOT NULL,
	"registrada_en" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "llegada_participante_id_unique" UNIQUE("participante_id"),
	CONSTRAINT "llegada_tiempo" CHECK ("llegada"."tiempo_ms" >= 0)
);
--> statement-breakpoint
CREATE TABLE "participante" (
	"id" uuid PRIMARY KEY NOT NULL,
	"edicion_id" uuid NOT NULL,
	"dorsal" integer NOT NULL,
	"nombre" text NOT NULL,
	"categoria" text NOT NULL,
	CONSTRAINT "participante_dorsal_unico" UNIQUE("edicion_id","dorsal"),
	CONSTRAINT "participante_dorsal" CHECK ("participante"."dorsal" between 0 and 99999),
	CONSTRAINT "participante_nombre" CHECK (char_length(btrim("participante"."nombre")) between 1 and 120),
	CONSTRAINT "participante_categoria" CHECK ("participante"."categoria" in ('M', 'F'))
);
--> statement-breakpoint
CREATE TABLE "sesion" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"creada_en" timestamp (3) with time zone NOT NULL,
	"ultimo_uso_en" timestamp (3) with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cambio" ADD CONSTRAINT "cambio_edicion_id_edicion_id_fk" FOREIGN KEY ("edicion_id") REFERENCES "public"."edicion"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "llegada" ADD CONSTRAINT "llegada_participante_id_participante_id_fk" FOREIGN KEY ("participante_id") REFERENCES "public"."participante"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participante" ADD CONSTRAINT "participante_edicion_id_edicion_id_fk" FOREIGN KEY ("edicion_id") REFERENCES "public"."edicion"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cambio_conflictos" ON "cambio" USING btree ("edicion_id","orden") WHERE "cambio"."estado" = 'conflicto';
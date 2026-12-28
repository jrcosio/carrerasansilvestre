# Data Model: Gestión y clasificaciones de la San Silvestre Purriega

Este documento es la referencia única de campos y restricciones. El código usa los nombres en español y sin
tildes ni eñes.

## Relaciones

```text
Edicion 1 ── n Participante 1 ── 0..1 Llegada
Edicion 1 ── n Cambio
Administrador 1 ── n Sesion
```

## Edicion

| Campo | Tipo | Restricciones |
|-------|------|---------------|
| `Edicion.id` | uuid | Clave primaria |
| `Edicion.anio` | entero | Obligatorio, único, entre 2000 y 2100 |
| `Edicion.fecha` | fecha | Obligatoria, dentro de `Edicion.anio` |
| `Edicion.estado` | texto | `abierta` o `cerrada`; por defecto `abierta` |
| `Edicion.cronoEstado` | texto | `detenido`, `en_marcha` o `pausado`; por defecto `detenido` |
| `Edicion.cronoId` | uuid | Nulo solo si `detenido`. Identifica la cuenta actual; cambia al iniciar desde cero |
| `Edicion.cronoIniciadoEn` | instante | Obligatorio si `en_marcha`; nulo en los demás estados |
| `Edicion.cronoAcumuladoMs` | entero | Igual o mayor que 0; es 0 si `detenido` |
| `Edicion.version` | entero | Empieza en 0 y sube en 1 con cada cambio aplicado, conflicto nuevo o resolución |

**Transiciones de estado**: `abierta` → `cerrada` (sin conflictos pendientes) y `cerrada` → `abierta`.

**Transiciones del crono**:

| Desde | Acción | Hasta | Efecto |
|-------|--------|-------|--------|
| `detenido` | iniciar | `en_marcha` | `cronoId` nuevo, `cronoIniciadoEn` = instante de inicio |
| `en_marcha` | pausar | `pausado` | `cronoAcumuladoMs` = tiempo que marcaba; `cronoIniciadoEn` nulo |
| `pausado` | iniciar | `en_marcha` | Mismo `cronoId`; `cronoIniciadoEn` = instante de reanudación |
| cualquiera | reiniciar | `detenido` | `cronoId` nulo y acumulado 0. Las llegadas se conservan |

**Tiempo del crono**: `cronoAcumuladoMs + (ahora − cronoIniciadoEn)` si está en marcha; si no,
`cronoAcumuladoMs`. `ahora` es siempre la hora del servidor estimada por el dispositivo.

## Participante

| Campo | Tipo | Restricciones |
|-------|------|---------------|
| `Participante.id` | uuid | Clave primaria, generada en el dispositivo |
| `Participante.edicionId` | uuid | Obligatorio, referencia a `Edicion.id` |
| `Participante.dorsal` | entero | Obligatorio, entre 0 y 99999, único por edición |
| `Participante.nombre` | texto | Obligatorio, de 1 a 120 caracteres sin contar espacios al principio y al final |
| `Participante.categoria` | texto | Obligatorio, `M` o `F` |

## Llegada

| Campo | Tipo | Restricciones |
|-------|------|---------------|
| `Llegada.id` | uuid | Clave primaria, generada en el dispositivo |
| `Llegada.participanteId` | uuid | Obligatorio, único, referencia a `Participante.id`; se borra con él |
| `Llegada.tiempoMs` | entero | Obligatorio, igual o mayor que 0 |
| `Llegada.registradaEn` | instante | Obligatorio; hora del servidor estimada al confirmar |

**Orden de la clasificación**: `tiempoMs`, después `registradaEn` y, por último, `id`. La posición no se
guarda: se calcula en cada clasificación.

## Cambio

Guarda cada acción recibida. Sirve para no aplicar dos veces la misma, para mostrar conflictos y como
historial.

| Campo | Tipo | Restricciones |
|-------|------|---------------|
| `Cambio.id` | uuid | Clave primaria, generada en el dispositivo |
| `Cambio.orden` | entero largo | Generado por el servidor; fija el orden en que se muestran y se reintentan |
| `Cambio.edicionId` | uuid | Obligatorio, referencia a `Edicion.id` |
| `Cambio.dispositivoId` | uuid | Obligatorio |
| `Cambio.tipo` | texto | Uno de los tipos de [contracts/cambios.md](contracts/cambios.md) |
| `Cambio.datos` | json | Obligatorio, válido para su `Cambio.tipo` |
| `Cambio.hechoEn` | instante | Obligatorio; hora del servidor estimada por el dispositivo |
| `Cambio.recibidoEn` | instante | Obligatorio; lo pone el servidor |
| `Cambio.estado` | texto | `aplicado`, `conflicto` o `descartado` |
| `Cambio.motivo` | texto | Obligatorio si `conflicto`; nulo si `aplicado` |

**Transiciones**: `conflicto` → `aplicado` o `descartado`, siempre por decisión del organizador o porque se
resolvió el conflicto del que dependía.

**En el dispositivo** hay además un estado `pendiente`, que existe solo hasta recibir la respuesta del
servidor.

## Administrador

| Campo | Tipo | Restricciones |
|-------|------|---------------|
| `Administrador.id` | entero | Siempre 1: solo hay una cuenta |
| `Administrador.usuario` | texto | Obligatorio; por defecto `admin` |
| `Administrador.contrasenaHash` | texto | Obligatorio; scrypt con sal propia y parámetros incluidos |

La contraseña en claro no se guarda ni se registra. Debe tener entre 10 y 200 caracteres.

## Sesion

| Campo | Tipo | Restricciones |
|-------|------|---------------|
| `Sesion.tokenHash` | texto | Clave primaria; SHA-256 del valor de la cookie |
| `Sesion.creadaEn` | instante | Obligatorio |
| `Sesion.ultimoUsoEn` | instante | Obligatorio; caduca 7 días después |

## Almacén del dispositivo (IndexedDB)

| Almacén | Contenido |
|---------|-----------|
| `estados` | Último estado del servidor de cada edición abierta en el dispositivo, con su versión |
| `cambios` | Cambios pendientes, en orden de creación |
| `ajustes` | `dispositivoId`, edición elegida y diferencia de reloj con el servidor |

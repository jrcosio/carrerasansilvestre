# Contrato: cambios

Un cambio es la unidad de trabajo entre el dispositivo y el servidor. Los campos y sus límites están en
[data-model.md](../data-model.md).

```json
{
  "id": "uuid",
  "dispositivoId": "uuid",
  "tipo": "llegada.registrar",
  "hechoEn": "2026-12-31T17:32:10.412Z",
  "datos": { }
}
```

## Tipos

| Tipo | Datos | Conflictos posibles |
|------|-------|---------------------|
| `participante.crear` | `participanteId`, `dorsal`, `nombre`, `categoria` | `dorsal_duplicado` |
| `participante.editar` | `participanteId`, `dorsal`, `nombre`, `categoria` | `dorsal_duplicado`, `participante_no_existe` |
| `participante.borrar` | `participanteId` | ninguno; si ya no existe, se da por aplicado |
| `crono.iniciar` | `cronoId`, `iniciadoEn`, `acumuladoMs` | `crono_ya_en_marcha` |
| `crono.pausar` | `cronoId`, `acumuladoMs` | `crono_distinto` |
| `crono.reiniciar` | ninguno | ninguno |
| `llegada.registrar` | `llegadaId`, `participanteId` o nulo, `dorsal`, `cronoId` o nulo, `tiempoMs` | `participante_no_existe`, `dorsal_desconocido`, `llegada_duplicada`, `crono_distinto` |
| `llegada.borrar` | `llegadaId` | ninguno; si ya no existe, se da por aplicado |

Cualquier tipo puede quedar además como `edicion_cerrada`.

## Reglas

1. Los cambios se aplican de uno en uno y en el orden del envío.
2. Un `id` ya recibido no se vuelve a aplicar: se devuelve su resultado anterior.
3. Un cambio en conflicto no impide aplicar los siguientes.
4. `llegada.registrar` usa `participanteId` si viene. Si es nulo, busca el dorsal en el servidor.
5. Una llegada tomada con el crono sin iniciar lleva `cronoId` nulo y no genera `crono_distinto`.
6. Siempre que se aplica un cambio o se resuelve un conflicto, el servidor vuelve a probar los conflictos de la
   edición cuyo motivo sea `participante_no_existe`, `dorsal_desconocido` o `crono_distinto`, por orden de
   llegada. Así, una llegada sin inscribir se asigna sola en cuanto se inscribe ese dorsal.
7. Las mismas reglas, en `shared/`, se ejecutan en el dispositivo y en el servidor.

## Resolución de conflictos

| Motivo | Opciones |
|--------|----------|
| `dorsal_duplicado` | `cambiar_dorsal` (con `dorsal`), `descartar` |
| `participante_no_existe`, `dorsal_desconocido` | en llegadas, `asignar_dorsal` (con `dorsal`); en todos, `descartar` |
| `llegada_duplicada` | `usar_este_tiempo`, `descartar` |
| `crono_ya_en_marcha` | `usar_este_inicio`, `descartar` |
| `crono_distinto` | en llegadas, `usar_este_tiempo` o `recalcular` con el crono del servidor; en todos, `descartar` |
| `edicion_cerrada` | `reintentar` (tras reabrirla), `descartar` |

Si al resolver un conflicto aparece otro distinto, la respuesta es `200` y el conflicto sigue abierto con el
motivo nuevo. Si la opción no cambia nada, la respuesta es `409`.

`recalcular` usa `Llegada.registradaEn` y el inicio guardado en el servidor. Solo se ofrece si el crono del
servidor está en marcha y no se ha pausado.

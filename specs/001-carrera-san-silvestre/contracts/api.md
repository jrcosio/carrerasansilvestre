# Contrato: API HTTP

- Todo en JSON con UTF-8. Los instantes van en ISO 8601 y UTC; los tiempos de carrera, en milisegundos.
- Las rutas `/api/gestion/*` exigen sesión. Sin ella responden `401`.
- Toda petición que cambia datos exige `Content-Type: application/json` y una cabecera `Origin` del propio
  sitio; si no, `403`.
- Los errores tienen siempre esta forma, con un mensaje en español listo para mostrar:

```json
{ "error": { "codigo": "dorsal_duplicado", "mensaje": "El dorsal 12 ya existe", "campo": "dorsal" } }
```

## Públicas

| Método y ruta | Respuesta |
|---------------|-----------|
| `GET /api/publico/ediciones` | `200` lista de `{ anio, fecha, estado }`, de la más reciente a la más antigua |
| `GET /api/publico/ediciones/:anio/clasificacion` | `200` clasificación, `304` sin cambios, `404` sin edición |
| `GET /api/salud` | `200` si el servicio y la base de datos responden; `503` si no |

La clasificación se identifica con `ETag` y contiene solo estos datos:

```json
{
  "anio": 2026,
  "fecha": "2026-12-31",
  "estado": "abierta",
  "llegadas": [
    { "dorsal": 12, "nombre": "Nombre de ejemplo", "categoria": "F", "tiempoMs": 1834210 }
  ]
}
```

Las llegadas van ya ordenadas. La posición en General, Masculina y Femenina se calcula en el navegador con
las reglas de `shared/`.

## Acceso

| Método y ruta | Cuerpo | Respuesta |
|---------------|--------|-----------|
| `POST /api/sesion` | `usuario`, `contrasena` | `204` y cookie; `401` datos erróneos; `429` bloqueado, con `Retry-After` |
| `GET /api/sesion` | | `200` `{ usuario }` o `401` |
| `DELETE /api/sesion` | | `204` |
| `PUT /api/gestion/contrasena` | `actual`, `nueva` | `204`; `400` nueva no válida; `403` actual errónea |

## Ediciones

| Método y ruta | Cuerpo | Respuesta |
|---------------|--------|-----------|
| `GET /api/gestion/ediciones` | | `200` lista de ediciones |
| `POST /api/gestion/ediciones` | `anio`, `fecha` | `201` edición; `409` el año ya existe |
| `PUT /api/gestion/ediciones/:id/estado` | `estado` | `200` edición; `409` hay conflictos sin resolver |

## Sincronización

| Método y ruta | Cuerpo | Respuesta |
|---------------|--------|-----------|
| `GET /api/gestion/ediciones/:id` | | `200` estado completo; `304` sin cambios |
| `POST /api/gestion/ediciones/:id/cambios` | `cambios`: de 1 a 200 | `200` `resultados` y estado completo |
| `POST /api/gestion/conflictos/:cambioId/resolucion` | `opcion` y, según el caso, `dorsal` | `200` estado completo; `409` la opción no resuelve el conflicto |
| `GET /api/gestion/hora` | | `200` `{ ahora }`, sin caché |

`resultados` tiene un elemento por cambio, en el mismo orden: `{ id, estado, motivo }`.

El estado completo contiene `edicion` (con el crono y la versión), `participantes`, `llegadas`, `conflictos`
y `ahora`. Cada conflicto es `{ cambio, motivo }`; los datos con los que choca ya están en el
mismo estado. El formato de los cambios está en [cambios.md](cambios.md).

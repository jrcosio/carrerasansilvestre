# San Silvestre Purriega

Aplicación para gestionar y publicar la San Silvestre del Valle de Polaciones (Cantabria).

- **Gestión** (`/gestion`), con usuario y contraseña: inscribir atletas, corregir la lista, llevar el crono y
  registrar llegadas por dorsal. Sigue funcionando sin cobertura.
- **Clasificaciones** (`/`), abiertas a todo el mundo: la carrera en directo y los resultados de cada año.

## El día de la carrera

**Antes, con cobertura**

1. En cada dispositivo que se vaya a usar, entra en `/gestion` y abre Registro, Lista y Crono. Así la aplicación
   queda guardada en él. En el móvil conviene añadirla a la pantalla de inicio.
2. Comprueba que arriba pone «Todo guardado».
3. Haz una copia de seguridad (más abajo).

**Durante**

- **Inscribir**: dorsal, Intro, nombre, Intro, `M` o `F`, Intro. El cursor vuelve solo a Dorsal.
- **Salida**: en Crono, pulsa Iniciar. Si recargas o cierras la página, el crono no se pierde.
- **Meta**: teclea el dorsal y pulsa Intro. El tiempo es el del momento en que pulsas.
- **Si se va la cobertura**, sigue igual. Arriba verás cuántos cambios faltan por enviar, y se envían solos al
  volver la red. No borres los datos del navegador ni cierres la sesión hasta que ponga «Todo guardado».
- **Si aparece «Resolver 1 conflicto»**, dos dispositivos han guardado datos que no encajan, por ejemplo el mismo
  dorsal para dos personas. No se ha perdido nada: puedes decidirlo cuando haya un hueco.

**Después**: en Ediciones, cierra la carrera. La clasificación pasa de provisional a definitiva.

## Instalar en el servidor

Hace falta una máquina con Docker, un dominio que apunte a ella y los puertos 80 y 443 abiertos.

```bash
cp .env.example .env
```

Rellena `.env` con el dominio y las dos contraseñas. Después:

```bash
docker compose up -d --build --wait
```

Entra en `https://tu-dominio/gestion` con el usuario `admin` y la contraseña inicial, y cámbiala en Contraseña.

### Si la máquina ya tiene un proxy con HTTPS

Deja `COMPOSE_PROFILES=` vacío en `.env` y dirige tu proxy a la aplicación:

- Proxy instalado en la propia máquina: `http://127.0.0.1:3000`.
- Proxy en otro contenedor: conéctalo a la red `sansilvestre_default` y dirígelo a `sansilvestre-app-1:3000`.

El proxy debe enviar la cabecera `X-Forwarded-For` con la dirección del visitante. HTTPS es imprescindible: sin
él, el navegador no permite trabajar sin conexión.

### Actualizar

```bash
docker compose up -d --build --wait
```

No actualices durante la carrera. En los dispositivos, la versión nueva aparece al cerrar y volver a abrir la
aplicación.

## Copias de seguridad

Hacer una copia, también con la carrera en marcha. Se guarda en `copias/`:

```bash
./scripts/copia.sh
```

Restaurarla. Antes de cambiar nada, guarda otra copia de lo que hay:

```bash
./scripts/restaurar.sh copias/sansilvestre-AAAAMMDD-HHMMSS.dump
```

Para el día de la carrera, esta línea de `crontab -e` hace una cada 5 minutos (cambia la ruta):

```text
*/5 * * * * cd /ruta/de/la/aplicacion && ./scripts/copia.sh >/dev/null
```

Las copias no se borran solas y contienen los nombres de los inscritos. Guarda alguna fuera del servidor.

## Contraseña olvidada

```bash
docker compose exec app node backend/src/cli/restablecer-contrasena.ts
```

Pide la nueva y cierra todas las sesiones abiertas.

## Desarrollo

Requiere Node 26 y Docker.

```bash
npm install
```

```bash
npm run dev
```

La web queda en `http://localhost:5173` y la gestión en `/gestion`. La contraseña de desarrollo está en
`backend/.env.desarrollo`.

| Orden                                 | Qué hace                                                   |
| ------------------------------------- | ---------------------------------------------------------- |
| `npm run comprobar`                   | Tipos, estilo y todas las pruebas, a la vez                |
| `npm test`                            | Pruebas unitarias y de integración, con un PostgreSQL real |
| `npm run test:e2e`                    | La aplicación entera en un navegador                       |
| `npm run test:despliegue`             | La imagen de Docker, las copias y 500 visitantes a la vez  |
| `npm run carga -- https://tu-dominio` | 500 visitantes contra un servidor real                     |

- `shared/`: las reglas de la carrera, iguales en el navegador y en el servidor.
- `backend/`: la API, con Fastify y PostgreSQL.
- `frontend/`: la web, con React.
- `specs/`: la especificación, el plan y las tareas, con [Spec Kit](https://github.com/github/spec-kit).

`index.html` es la versión anterior, que sigue publicada en
<https://jrcosio.github.io/carrerasansilvestre/> hasta que pase la carrera.

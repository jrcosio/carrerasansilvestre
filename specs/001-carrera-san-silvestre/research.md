# Research: Gestión y clasificaciones de la San Silvestre Purriega

Versiones consultadas en los registros de npm y Docker el 2026-12-28.

## 1. Un solo lenguaje y reglas compartidas

- **Decision**: TypeScript 7 en todo el proyecto, con un paquete `shared/` que contiene las reglas de la
  carrera (crono, clasificación, validación, CSV y aplicación de cambios).
- **Rationale**: sin conexión, el navegador tiene que aplicar las mismas reglas que el servidor. Escribirlas
  una vez evita que discrepen y permite probarlas a fondo con pruebas unitarias rápidas.
- **Alternatives considered**: backend en Python (FastAPI) o Java: obligan a duplicar las reglas en dos
  lenguajes.

## 2. Backend

- **Decision**: Node 26 con Fastify 5, Zod 4 para validar y Drizzle ORM 0.45 sobre `pg`. Node ejecuta el
  TypeScript directamente, sin paso de compilación.
- **Rationale**: Fastify trae cookies, cabeceras de seguridad y ficheros estáticos con complementos oficiales.
  Drizzle da consultas con tipos y migraciones en SQL que se pueden leer.
- **Alternatives considered**: NestJS, excesivo para unas 15 rutas. SQL a mano, que exige escribir un gestor
  de migraciones propio.

- **Bloqueo de intentos**: propio, en memoria. `@fastify/rate-limit` cuenta todas las peticiones, y FR-003 pide
  contar solo los fallos seguidos. La dirección del visitante se toma de `X-Forwarded-For` únicamente si la
  petición llega de una red indicada en `PROXIES_DE_CONFIANZA`, para que nadie pueda fingir otra.

## 3. Frontend

- **Decision**: React 19 con Vite 8, React Router 8 y Tailwind 4. Un único frontend con la parte pública y la
  privada; la privada se carga aparte.
- **Rationale**: el visitante descarga solo lo público, y la gestión puede guardarse entera para funcionar
  sin red.
- **Alternatives considered**: seguir con JavaScript sin framework: el estado sin conexión y los conflictos lo
  harían difícil de mantener. Next.js: añade un servidor de renderizado que aquí no aporta nada.

## 4. Trabajo sin conexión

- **Decision**: primero local. Cada acción es un **cambio** con identificador propio, que se guarda en
  IndexedDB (Dexie 4), se aplica en pantalla y se envía después al servidor. La pantalla muestra siempre
  «último estado del servidor + cambios pendientes». `vite-plugin-pwa` 2 guarda la aplicación en el
  dispositivo.
- **Rationale**: hay un solo camino, con red o sin ella, así que el modo sin conexión se usa y se prueba
  siempre. El identificador hace que reenviar un cambio no lo duplique (FR-029).
- **Alternatives considered**: llamar al servidor y usar una cola solo si falla: son dos caminos y el menos
  probado sería justo el del día de la carrera. Sincronización con CRDT: resuelve conflictos sola, pero aquí
  debe decidirlos una persona.

## 5. Conflictos

- **Decision**: el servidor aplica los cambios de uno en uno, con la edición bloqueada en la transacción. El
  que no cumple las reglas se guarda como conflicto con su motivo, y el organizador lo resuelve.
- **Rationale**: cumple el principio II, ningún dato se descarta en silencio.
- **Alternatives considered**: que gane el último: perdería inscripciones o tiempos sin avisar.

## 6. Crono

- **Decision**: no se guarda un contador, sino el instante de inicio y el tiempo acumulado. El tiempo es
  `acumulado + (ahora − inicio)`. Cada sincronización mide la diferencia entre el reloj del dispositivo y el
  del servidor, descontando la mitad del tiempo de ida y vuelta.
- **Rationale**: recargar o cerrar la página no afecta. En la aplicación actual, el inicio solo está en
  memoria y una recarga con el crono en marcha pierde el tiempo.
- **Precisión**: el dispositivo que registra guarda lo que marca su pantalla. Entre dispositivos, el error es
  como mucho la mitad del tiempo de ida y vuelta, dentro de los 0,5 segundos de SC-004 mientras este no pase
  de 1 segundo. Se descartan las mediciones más lentas y se conserva la mejor.

## 7. Clasificación en directo

- **Decision**: la web pública consulta cada 5 segundos, con `ETag`. El servidor guarda en memoria la
  clasificación de cada versión de la edición.
- **Rationale**: 500 visitantes son unas 100 peticiones por segundo, casi todas sin contenido. Soporta bien
  las conexiones que se cortan y cumple los 10 segundos de SC-005.
- **Alternatives considered**: WebSocket o SSE: más inmediato, pero con conexiones abiertas y reconexión que
  mantener.

## 8. Acceso

- **Decision**: contraseña cifrada con `scrypt` (incluido en Node), sesión en una cookie `HttpOnly`, `Secure` y
  `SameSite=Strict`, y resumen SHA-256 de la sesión en la base de datos. Los cambios exigen además que el
  origen de la petición sea el propio sitio.
- **Rationale**: permite cerrar sesiones desde el servidor (FR-007) sin dependencias nativas.
- **Alternatives considered**: JWT: no se puede revocar sin guardar estado. Argon2 en Node: buena opción, pero
  scrypt lleva más tiempo como interfaz estable y es suficiente para una cuenta.

## 9. Pruebas

- **Decision**: Vitest 5 para unitarias e integración, Testcontainers 12 con PostgreSQL 18 real, y Playwright
  1.65 con axe para extremo a extremo y accesibilidad.
- **Rapidez sin perder fiabilidad**: las suites se ejecutan en paralelo. En integración, un solo contenedor de
  PostgreSQL y una base de datos clonada por fichero. En extremo a extremo, cada proceso tiene su propio
  servidor y su propia base de datos. El corte de 30 minutos se simula adelantando el reloj del navegador.
- **Alternatives considered**: base de datos simulada: no detecta errores de restricciones ni de bloqueos,
  que aquí son esenciales.

## 10. Formato y lint

- **Decision**: Biome 2.
- **Rationale**: `typescript-eslint` 8.77 declara compatibilidad solo con TypeScript anterior a 6.1, así que no
  sirve con TypeScript 7.
- **Alternatives considered**: bajar a TypeScript 6 para mantener ESLint: no aporta nada en un proyecto nuevo.

## 11. Despliegue

- **Decision**: Docker Compose con tres servicios: `db` (PostgreSQL 18, sin puerto público), `app` (API y web en
  una imagen) y `caddy` (HTTPS automático). Caddy es un perfil que se puede desactivar.
- **Rationale**: el modo sin conexión exige HTTPS y Caddy obtiene y renueva los certificados solo. Si la
  máquina ya tiene un proxy, se desactiva el perfil y se apunta el proxy a `app`.
- **Alternatives considered**: Nginx con Certbot: más piezas que mantener. Contenedores separados para web y
  API: más configuración sin ventaja a este tamaño.

## 12. Dirección de diseño

- **Decision**: «Nochevieja en Polaciones». La portada es una noche de invierno con la silueta de Peña Labra,
  nieve y chispas de bengala. La mascota es la del cartel oficial, un muñeco
  de nieve con gorro navideño que corre en albarcas, recortada del propio cartel igual que los escudos. Las
  llegadas se celebran con una pequeña lluvia de confeti.
- **Dos ambientes**: la parte pública es nocturna y festiva. La gestión usa la misma identidad sobre fondo
  claro, con texto grande y sin animaciones que distraigan, porque se usa al aire libre.
- **Paleta y contraste medido**:

  | Uso | Colores | Contraste |
  |-----|---------|-----------|
  | Texto principal en gestión | noche `#12234A` sobre nieve `#F7FAFF` | 14,71 |
  | Texto en portada | blanco `#FFFFFF` sobre noche `#12234A` | 15,38 |
  | Destacados en portada | bengala `#FFC93C` sobre noche | 10,02 |
  | Datos secundarios en portada | hielo `#BFE3F5` sobre noche | 11,37 |
  | Botón principal | blanco sobre rojo `#C8202F` | 5,67 |
  | Botón de confirmación | blanco sobre prado `#1B6B50` | 6,43 |

  No se usa rojo sobre noche (2,71) ni rojo sobre bengala (3,69) para texto normal.
- **Tipografía**: Bricolage Grotesque en titulares y Outfit en texto, servidas desde la aplicación. En el crono,
  cada cifra ocupa una celda de ancho fijo para que los números no bailen.
- **Alternatives considered**: mantener el tema oscuro actual: se lee peor a pleno sol. Motivos navideños
  genéricos: no dicen nada del valle.

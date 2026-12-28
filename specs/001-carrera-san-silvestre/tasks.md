# Tasks: Gestión y clasificaciones de la San Silvestre Purriega

**Input**: Design documents from `/specs/001-carrera-san-silvestre/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/)

**Tests**: obligatorias. La constitución (principio III) exige escribirlas y verlas fallar antes de implementar.

**Organization**: agrupadas por historia de usuario, para entregar y probar cada una por separado.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (ficheros distintos, sin dependencias pendientes)
- **[Story]**: historia a la que pertenece (US1 a US7)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: esqueleto del proyecto y herramientas

- [X] T001 Crear el espacio de trabajo npm con los paquetes de plan.md en `package.json`, `shared/package.json`, `backend/package.json` y `frontend/package.json`, sin tocar `index.html`
- [X] T002 [P] Configurar TypeScript estricto en `tsconfig.base.json` y en el `tsconfig.json` de cada paquete
- [X] T003 [P] Configurar Biome en `biome.json` y excluir artefactos y secretos en `.gitignore`
- [X] T004 [P] Configurar Vitest por proyectos (shared, backend, frontend) en paralelo en `vitest.config.ts`
- [X] T005 [P] Configurar Playwright con un servidor y una base de datos por proceso en `e2e/playwright.config.ts` y `e2e/entorno.ts`
- [X] T006 Definir los comandos `dev` y `comprobar` (tipos, lint y pruebas a la vez) en `package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: reglas compartidas, base de datos, API y almacén local que necesitan todas las historias

**⚠️ CRITICAL**: ninguna historia puede empezar hasta terminar esta fase

### Pruebas

- [X] T007 [P] Pruebas unitarias de formato de tiempo y de cálculo del crono (inicio, pausa, reanudación, reinicio) en `shared/test/tiempo.test.ts` y `shared/test/crono.test.ts`
- [X] T008 [P] Pruebas unitarias de validación de campos en `shared/test/validacion.test.ts`
- [X] T009 [P] Pruebas unitarias de aplicación de cada tipo de cambio y de cada conflicto de contracts/cambios.md en `shared/test/aplicar.test.ts`
- [X] T010 [P] Pruebas de integración de migraciones y restricciones contra PostgreSQL real en `backend/test/integracion/esquema.test.ts`
- [X] T011 [P] Pruebas del almacén local: guardar antes de confirmar y conservar tras recargar, en `frontend/test/almacen.test.ts`

### Implementación

- [X] T012 [P] Implementar formato de tiempo y crono según `Edicion.cronoEstado`, `Edicion.cronoId`, `Edicion.cronoIniciadoEn` y `Edicion.cronoAcumuladoMs` de data-model.md en `shared/src/tiempo.ts` y `shared/src/crono.ts`
- [X] T013 [P] Implementar los esquemas de validación de `Participante.dorsal`, `Participante.nombre`, `Participante.categoria`, `Llegada.tiempoMs`, `Edicion.anio` y `Edicion.fecha` según data-model.md en `shared/src/validacion.ts`
- [X] T014 Definir los tipos de cambio, motivos y resoluciones de contracts/cambios.md, con `Cambio.tipo` y `Cambio.datos` según data-model.md, en `shared/src/cambios.ts`
- [X] T015 Implementar la función pura que aplica un cambio a un estado y devuelve el nuevo estado o un conflicto en `shared/src/aplicar.ts`
- [X] T016 Definir las tablas con todas las restricciones de data-model.md, incluidas `Edicion.id`, `Participante.id`, `Llegada.id`, `Participante.edicionId`, `Llegada.participanteId`, `Llegada.registradaEn`, `Edicion.estado`, `Edicion.version`, `Cambio.orden`, `Cambio.edicionId`, `Cambio.dispositivoId`, `Cambio.hechoEn`, `Cambio.recibidoEn`, `Cambio.estado`, `Cambio.motivo`, `Administrador.id`, `Administrador.usuario`, `Administrador.contrasenaHash`, `Sesion.tokenHash`, `Sesion.creadaEn` y `Sesion.ultimoUsoEn`, en `backend/src/bd/esquema.ts` y su migración en `backend/src/bd/migraciones/`
- [X] T017 Implementar la conexión y las migraciones al arrancar en `backend/src/bd/conexion.ts`
- [X] T018 [P] Leer y validar la configuración, con error claro si falta un dato, en `backend/src/config.ts`
- [X] T019 Montar Fastify con cabeceras de seguridad, comprobación de origen, formato de errores, registro sin datos personales y `GET /api/salud` en `backend/src/app.ts`, `backend/src/rutas/salud.ts` y `backend/src/servidor.ts`
- [X] T020 [P] Implementar el almacén local (estados, cambios pendientes y ajustes) en `frontend/src/datos/almacen.ts`
- [X] T021 [P] Crear la base visual de research.md §12 (colores, tipografías propias, botones, campos, avisos y diálogos de confirmación) en `frontend/src/diseno/`
- [X] T022 Crear la entrada de la web y las rutas públicas y privadas en `frontend/src/main.tsx` y `frontend/src/rutas.tsx`

**Checkpoint**: reglas probadas, base de datos migrada y web vacía funcionando

---

## Phase 3: User Story 1 - Entrar en la parte privada (Priority: P1) 🎯 MVP

**Goal**: solo el administrador entra en la gestión

**Independent Test**: abrir la gestión sin sesión, con datos erróneos y con los correctos

### Tests for User Story 1 ⚠️

- [X] T023 [P] [US1] Prueba de integración de sesión: entrada, error genérico, bloqueo tras 5 fallos, caducidad a los 7 días y cierre, en `backend/test/integracion/sesion.test.ts`
- [X] T024 [P] [US1] Prueba de integración que recorre todas las rutas `/api/gestion/*` y exige `401` sin sesión y `403` con otro origen, en `backend/test/integracion/proteccion.test.ts`
- [X] T025 [P] [US1] Prueba de extremo a extremo de los 5 escenarios en `e2e/us1-acceso.spec.ts`

### Implementation for User Story 1

- [X] T026 [US1] Implementar cifrado con scrypt, creación del administrador inicial, sesiones y límite de intentos en `backend/src/servicios/acceso.ts`
- [X] T027 [US1] Implementar las rutas de sesión y la protección de `/api/gestion/*` en `backend/src/rutas/sesion.ts` y `backend/src/rutas/proteccion.ts`
- [X] T028 [P] [US1] Implementar el cliente de API con errores en español en `frontend/src/datos/api.ts`
- [X] T029 [US1] Crear la pantalla de acceso y el marco de la gestión, con navegación a Registro, Lista y Crono y cierre de sesión, en `frontend/src/gestion/Acceso.tsx` y `frontend/src/gestion/Marco.tsx`

**Checkpoint**: la gestión está protegida

---

## Phase 4: User Story 2 - Inscribir atletas sobre la marcha (Priority: P1)

**Goal**: inscripción rápida, lista editable y contadores, guardados en el servidor

**Independent Test**: inscribir varios atletas solo con el teclado, corregir uno y borrar otro

### Tests for User Story 2 ⚠️

- [X] T030 [P] [US2] Prueba de integración de creación de ediciones y de envío de cambios de participantes, incluido el reenvío del mismo cambio, en `backend/test/integracion/participantes.test.ts`
- [X] T031 [P] [US2] Pruebas del formulario: cursor, vaciado, avisos y uso solo con teclado, en `frontend/test/Registro.test.tsx`
- [X] T032 [P] [US2] Prueba de extremo a extremo de los 7 escenarios, con 20 inscripciones seguidas solo con teclado, en `e2e/us2-registro.spec.ts`

### Implementation for User Story 2

- [X] T033 [US2] Implementar la consulta y creación de ediciones en `backend/src/servicios/ediciones.ts` y `backend/src/rutas/gestion.ts`
- [X] T034 [US2] Implementar la recepción de cambios en transacción, con la edición bloqueada y sin repetir `Cambio.id`, en `backend/src/servicios/sincronizacion.ts` y `backend/src/rutas/gestion.ts`
- [X] T035 [US2] Implementar el estado visible (servidor más pendientes) y el envío de cambios en `frontend/src/datos/gestion.ts` y `frontend/src/datos/sincronizacion.ts`
- [X] T036 [P] [US2] Crear la pantalla de Registro con contadores en `frontend/src/gestion/Registro.tsx`
- [X] T037 [P] [US2] Crear la Lista con edición y borrado confirmado en `frontend/src/gestion/Lista.tsx`
- [X] T038 [US2] Ofrecer la creación de la edición del año si no existe en `frontend/src/gestion/NuevaEdicion.tsx`

**Checkpoint**: se puede inscribir a todos los atletas

---

## Phase 5: User Story 3 - Cronometrar y registrar llegadas (Priority: P1)

**Goal**: crono que no se pierde, llegadas por dorsal, clasificación y descargas

**Independent Test**: iniciar el crono, registrar llegadas, recargar y comprobar tiempos y descargas

### Tests for User Story 3 ⚠️

- [X] T039 [P] [US3] Pruebas unitarias de orden, empates y posiciones por categoría en `shared/test/clasificacion.test.ts`
- [X] T040 [P] [US3] Pruebas unitarias del CSV, con la salida de `index.html` como referencia y nombres con tildes, comillas y punto y coma, en `shared/test/csv.test.ts`
- [X] T041 [P] [US3] Pruebas unitarias de la corrección del reloj, con dispositivos adelantados y redes lentas, en `frontend/test/reloj.test.ts`
- [X] T042 [P] [US3] Prueba de integración de cambios de crono y llegadas en `backend/test/integracion/llegadas.test.ts`
- [X] T043 [P] [US3] Prueba de extremo a extremo de los 9 escenarios, con doble pulsación, recarga con el crono en marcha y respuesta por debajo de 0,2 s, en `e2e/us3-crono.spec.ts`

### Implementation for User Story 3

- [X] T044 [P] [US3] Implementar orden y posiciones en `shared/src/clasificacion.ts`
- [X] T045 [P] [US3] Implementar el CSV en `shared/src/csv.ts`
- [X] T046 [US3] Implementar `GET /api/gestion/hora` en `backend/src/rutas/gestion.ts` y la corrección del reloj en `frontend/src/datos/reloj.ts`
- [X] T047 [US3] Crear el crono con cifras de ancho fijo y sus controles en `frontend/src/gestion/Crono.tsx`
- [X] T048 [US3] Crear el registro de llegadas, que toma el tiempo al confirmar, en `frontend/src/gestion/RegistrarLlegada.tsx`
- [X] T049 [US3] Crear la clasificación de gestión con borrado y descargas en `frontend/src/gestion/ClasificacionGestion.tsx`

**Checkpoint**: se puede celebrar una carrera completa con conexión

---

## Phase 6: User Story 4 - Seguir trabajando sin conexión (Priority: P1)

**Goal**: un corte de red no detiene la carrera ni pierde datos

**Independent Test**: cortar la red con la carrera en marcha, trabajar, recargar, reconectar y comprobar el servidor

### Tests for User Story 4 ⚠️

- [X] T050 [P] [US4] Prueba de integración de todos los conflictos y resoluciones de contracts/cambios.md, con dos dispositivos a la vez, en `backend/test/integracion/conflictos.test.ts`
- [X] T051 [P] [US4] Pruebas de sincronización: orden, reintentos, respuesta perdida y sesión caducada, en `frontend/test/sincronizacion.test.ts`
- [X] T052 [P] [US4] Prueba de extremo a extremo de los 6 escenarios y de SC-003 (corte de 30 minutos con reloj simulado, 20 inscripciones y 50 llegadas) en `e2e/us4-sin-conexion.spec.ts`

### Implementation for User Story 4

- [X] T053 [US4] Guardar la aplicación en el dispositivo y pedir almacenamiento persistente en `frontend/vite.config.ts` y `frontend/src/datos/instalacion.ts`
- [X] T054 [US4] Completar la sincronización con reintentos, detección de red y sesión caducada en `frontend/src/datos/sincronizacion.ts`
- [X] T055 [US4] Implementar la resolución de conflictos y el reintento de los dependientes en `backend/src/servicios/sincronizacion.ts` y `backend/src/rutas/gestion.ts`
- [X] T056 [P] [US4] Mostrar siempre la conexión y los cambios pendientes en `frontend/src/gestion/EstadoConexion.tsx`
- [X] T057 [P] [US4] Crear la pantalla de conflictos con sus opciones en `frontend/src/gestion/Conflictos.tsx`
- [X] T058 [US4] Permitir guardar el tiempo de un dorsal desconocido sin conexión en `frontend/src/gestion/RegistrarLlegada.tsx`
- [X] T059 [US4] Avisar al cerrar sesión con cambios pendientes en `frontend/src/gestion/Marco.tsx`

**Checkpoint**: la gestión está lista para el día de la carrera

---

## Phase 7: User Story 5 - Consultar las clasificaciones públicas (Priority: P2)

**Goal**: cualquiera ve las clasificaciones por año, y la actual en directo

**Independent Test**: consultar una edición cerrada y otra en curso desde un móvil sin sesión

### Tests for User Story 5 ⚠️

- [X] T060 [P] [US5] Prueba de integración de las rutas públicas: solo los campos permitidos, `304` y `404`, en `backend/test/integracion/publico.test.ts`
- [X] T061 [P] [US5] Prueba de extremo a extremo de los 5 escenarios en tamaño móvil, con la llegada visible en menos de 10 s, en `e2e/us5-publico.spec.ts`

### Implementation for User Story 5

- [X] T062 [US5] Implementar la clasificación pública con memoria por versión en `backend/src/servicios/clasificacion.ts` y `backend/src/rutas/publico.ts`
- [X] T063 [P] [US5] Dibujar la portada nocturna con Peña Labra, la nieve y la mascota en `frontend/src/diseno/ilustraciones/`
- [X] T064 [US5] Crear la clasificación por año con General, Masculina y Femenina y actualización automática en `frontend/src/publico/Clasificacion.tsx`
- [X] T065 [US5] Crear el selector de años y las páginas sin datos en `frontend/src/publico/SelectorAnio.tsx` y `frontend/src/publico/SinDatos.tsx`

**Checkpoint**: la web pública está en marcha

---

## Phase 8: User Story 6 - Cerrar la carrera y conservar los años (Priority: P2)

**Goal**: resultados definitivos e histórico por años

**Independent Test**: cerrar una edición, comprobar que no admite cambios, reabrirla y crear otra

### Tests for User Story 6 ⚠️

- [X] T066 [P] [US6] Prueba de integración de cierre, reapertura, conflictos pendientes y cambios que llegan a una edición cerrada en `backend/test/integracion/cierre.test.ts`
- [X] T067 [P] [US6] Prueba de extremo a extremo de los 4 escenarios en `e2e/us6-ediciones.spec.ts`

### Implementation for User Story 6

- [X] T068 [US6] Implementar el cambio de estado de la edición en `backend/src/servicios/ediciones.ts` y `backend/src/rutas/gestion.ts`
- [X] T069 [US6] Crear la pantalla de ediciones para elegir, cerrar y reabrir en `frontend/src/gestion/Ediciones.tsx`
- [X] T070 [US6] Mostrar Registro, Lista y Crono en modo consulta si la edición está cerrada en `frontend/src/gestion/Marco.tsx`

**Checkpoint**: el ciclo completo de una edición funciona

---

## Phase 9: User Story 7 - Cambiar la contraseña (Priority: P3)

**Goal**: el organizador cambia la contraseña sin tocar el servidor

**Independent Test**: cambiarla y comprobar que solo la nueva permite entrar

### Tests for User Story 7 ⚠️

- [X] T071 [P] [US7] Prueba de integración de cambio, cierre de las demás sesiones y restablecimiento desde el servidor en `backend/test/integracion/contrasena.test.ts`
- [X] T072 [P] [US7] Prueba de extremo a extremo de los escenarios 1 y 2 en `e2e/us7-contrasena.spec.ts`

### Implementation for User Story 7

- [X] T073 [US7] Implementar el cambio de contraseña en `backend/src/servicios/acceso.ts` y `backend/src/rutas/gestion.ts`
- [X] T074 [US7] Implementar el restablecimiento desde el servidor en `backend/src/cli/restablecer-contrasena.ts`
- [X] T075 [US7] Crear el formulario de cambio en `frontend/src/gestion/Contrasena.tsx`

**Checkpoint**: todas las historias funcionan por separado

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: despliegue, calidad global y ensayo

- [X] T076 [P] Crear la imagen de producción en varias etapas y con usuario sin privilegios en `Dockerfile` y `.dockerignore`
- [X] T077 Crear el despliegue con PostgreSQL, aplicación y Caddy opcional en `docker-compose.yml`, `Caddyfile` y `.env.example`
- [X] T078 [P] Crear las copias de seguridad y su restauración en `scripts/copia.sh` y `scripts/restaurar.sh`
- [X] T079 [P] Comprobar accesibilidad AA, tamaño táctil y movimiento reducido en todas las pantallas en `e2e/accesibilidad.spec.ts`
- [X] T080 [P] Comprobar 500 visitantes simultáneos, en un minuto como máximo, en `e2e/carga.ts`
- [X] T081 Probar la imagen real: arranque en limpio, una carrera corta, copia y restauración, en `e2e/despliegue.spec.ts`
- [X] T082 [P] Reescribir la guía de uso, despliegue y copias en `README.md`
- [X] T083 Revisar que cada requisito de spec.md tiene su prueba y anotar la correspondencia en `specs/001-carrera-san-silvestre/checklists/cobertura.md`
- [ ] T084 Ejecutar la validación completa y el ensayo de `specs/001-carrera-san-silvestre/quickstart.md` en el servidor real

---

## Phase 11: Cambios pedidos tras la primera prueba en local

**Purpose**: identidad oficial de la carrera y dorsales con tres cifras

- [X] T085 [P] [US2] Probar y mostrar el dorsal con tres cifras como mínimo, en `shared/src/validacion.ts` y `frontend/src/diseno/componentes.tsx`
- [X] T086 [US3] Usar ese formato en los avisos, diálogos y conflictos de `frontend/src/gestion/`
- [X] T087 [P] [US5] Sustituir la mascota por la del cartel oficial en `frontend/src/diseno/Mascota.tsx`
- [X] T088 [US5] Mostrar organizadores y colaboradores en `frontend/src/publico/Pie.tsx`, con su prueba en `e2e/us5-publico.spec.ts`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (1)** → **Foundational (2)** → historias → **Polish (10)**
- T076 a T078 se pueden adelantar en cuanto termine la fase 2, para probar pronto en la máquina virtual

### User Story Dependencies

- **US1**: solo depende de la fase 2
- **US2**: depende de US1, porque sus rutas exigen sesión
- **US3**: depende de US2, porque necesita atletas inscritos
- **US4**: depende de US2 y US3, porque completa su funcionamiento sin red
- **US5**: depende de la fase 2 y de T044. Puede avanzar a la vez que US3 y US4 con datos de prueba
- **US6**: depende de US2. Para comprobar conflictos pendientes necesita también US4
- **US7**: depende de US1

### Within Each User Story

- Las pruebas se escriben primero y deben fallar
- Servicios antes que rutas, y rutas antes que pantallas
- Una historia se termina con todas sus pruebas en verde

---

## Parallel Example: User Story 3

```bash
# Pruebas de la historia, a la vez:
Task: "Orden, empates y posiciones en shared/test/clasificacion.test.ts"
Task: "CSV en shared/test/csv.test.ts"
Task: "Corrección del reloj en frontend/test/reloj.test.ts"
Task: "Cambios de crono y llegadas en backend/test/integracion/llegadas.test.ts"

# Reglas compartidas, a la vez:
Task: "Orden y posiciones en shared/src/clasificacion.ts"
Task: "CSV en shared/src/csv.ts"
```

---

## Implementation Strategy

### Lo imprescindible para la carrera

1. Fases 1 a 6: gestión completa y a prueba de cortes
2. Fase 7: clasificación pública en directo
3. T076 a T078 y T084: despliegue, copias y ensayo en el servidor real

Las fases 8 y 9 y el resto de la 10 completan el proyecto y pueden terminarse después de la carrera sin afectar
a ese día.

### Entrega por partes

Cada fase termina en un punto de control que se puede enseñar y probar. Si algo no convence, se corrige la
especificación antes de seguir.

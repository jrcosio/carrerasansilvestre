# Implementation Plan: Gestión y clasificaciones de la San Silvestre Purriega

**Branch**: `001-carrera-san-silvestre` | **Date**: 2026-12-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-carrera-san-silvestre/spec.md`

## Summary

La aplicación actual pasa a tener servidor, base de datos y parte pública sin perder su forma de trabajo. La
gestión guarda cada acción primero en el dispositivo y luego la sincroniza, de modo que un corte de red no
detiene la carrera. El servidor aplica las mismas reglas, contenidas en un paquete compartido, y publica la
clasificación en directo. Todo se despliega con Docker Compose.

## Technical Context

**Language/Version**: TypeScript 7 sobre Node 26

**Primary Dependencies**: Fastify 5, Zod 4, Drizzle ORM 0.45; React 19, React Router 8, Vite 8, Tailwind 4,
Dexie 4, vite-plugin-pwa 2

**Storage**: PostgreSQL 18 en el servidor; IndexedDB en el dispositivo de gestión

**Testing**: Vitest 5, Testing Library, Testcontainers 12 (PostgreSQL real), Playwright 1.65 con axe

**Target Platform**: servidor Linux con Docker Compose; navegadores actuales de móvil, tableta y ordenador

**Project Type**: aplicación web (frontend y backend con código compartido)

**Performance Goals**: respuesta en pantalla por debajo de 0,2 s; llegadas públicas en menos de 10 s; 500
visitantes simultáneos

**Constraints**: gestión operativa sin conexión, HTTPS obligatorio, recursos servidos desde la propia
aplicación, WCAG 2.2 AA

**Scale/Scope**: hasta 500 inscritos por edición, una edición al año, un administrador, unas 15 rutas de API
y 7 pantallas

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo se cumple | Antes | Después |
|-----------|----------------|-------|---------|
| I. El día de la carrera manda | Mismas tres pantallas, mismos campos y mismos mensajes. Las mejoras quedan como propuestas en la especificación | Cumple | Cumple |
| II. Ningún tiempo se pierde | Primero se guarda en el dispositivo; cambios con identificador propio; conflictos visibles ([cambios.md](contracts/cambios.md)) | Cumple | Cumple |
| III. Pruebas primero | Cada fase de tareas empieza por sus pruebas; PostgreSQL real; pruebas de corte, recarga y reenvío | Cumple | Cumple |
| IV. Público para leer, privado para escribir | Rutas separadas, sesión revocable, scrypt, límite de intentos y HTTPS ([api.md](contracts/api.md)) | Cumple | Cumple |
| V. Sencillez | Una imagen de aplicación, un `.env` y sin colas, cachés ni servicios externos | Cumple | Cumple |

## Project Structure

### Documentation (this feature)

```text
specs/001-carrera-san-silvestre/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md
│   └── cambios.md
├── checklists/
│   ├── cobertura.md
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
shared/                      # Reglas de la carrera, sin dependencias de red ni de base de datos
├── src/                     # tiempo, crono, clasificacion, validacion, cambios, aplicar, csv
└── test/

backend/
├── src/
│   ├── bd/                  # esquema, conexión y migraciones SQL
│   ├── servicios/           # acceso, estado, ediciones, sincronizacion, clasificacion
│   ├── rutas/               # publico, sesion, gestion, salud
│   ├── cli/                 # restablecer-contrasena
│   ├── config.ts
│   ├── app.ts
│   └── servidor.ts
└── test/
    ├── unitarias/
    └── integracion/

frontend/
├── public/                  # iconos de la aplicación
├── src/
│   ├── diseno/              # colores, tipografías, ilustraciones y componentes base
│   ├── datos/               # almacén local, sincronización, reloj y cliente de API
│   ├── publico/             # clasificación por años
│   ├── gestion/             # acceso, registro, lista, crono, conflictos y ajustes
│   └── rutas.tsx
└── test/

e2e/                         # Playwright: un fichero por historia, accesibilidad, despliegue y carga
scripts/                     # copia.sh, restaurar.sh
Dockerfile
docker-compose.yml
docker-compose.dev.yml      # base de datos para desarrollo
Caddyfile
.env.example
index.html                   # aplicación actual, intacta hasta después de la carrera
```

**Structure Decision**: aplicación web con `backend/` y `frontend/`, más `shared/` para que el navegador sin
conexión y el servidor apliquen exactamente las mismas reglas. Los tres son paquetes de un único espacio de
trabajo de npm. El motivo de cada elección está en [research.md](research.md).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Tercer paquete (`shared/`) | FR-027 exige aplicar las reglas sin conexión y FR-031 comprobarlas en el servidor | Duplicar las reglas en frontend y backend permite que discrepen justo el día de la carrera |
| Almacén local con sincronización y conflictos | FR-027 a FR-033 y principio II | Depender siempre de la red impediría registrar llegadas durante un corte |

# Quickstart: cómo arrancar y validar el sistema

## Requisitos

- Desarrollo: Node 26, npm 11 y Docker en marcha.
- Servidor: una máquina virtual con Docker y Docker Compose, los puertos 80 y 443 abiertos y un dominio que
  apunte a ella.

## Desarrollo

```bash
npm install
npm run dev
```

Arranca PostgreSQL en Docker, la API y la web. Resultado esperado: la web pública responde en
`http://localhost:5173` y la gestión en `http://localhost:5173/gestion`.

## Pruebas

```bash
npm run comprobar
```

Ejecuta a la vez tipos, lint y pruebas unitarias, de integración y de extremo a extremo. Resultado esperado:
todo en verde.

```bash
npm run test:despliegue
```

Construye la imagen real y la prueba en contenedores aparte: una carrera corta, copia, restauración y 500
visitantes. Tarda poco más de un minuto y al terminar lo borra todo.

## Despliegue

1. Copiar `.env.example` a `.env` y rellenar `DOMINIO`, `POSTGRES_PASSWORD` y `ADMIN_CONTRASENA_INICIAL`.
2. Ejecutar `docker compose up -d --build`.
3. Entrar en `https://<dominio>/gestion` y cambiar la contraseña inicial.

Si la máquina ya tiene un proxy con HTTPS, se vacía `COMPOSE_PROFILES` en `.env` y se dirige el proxy a
`127.0.0.1:3000`. Más detalles en el [README](../../README.md).

## Operación

| Acción | Comando |
|--------|---------|
| Hacer una copia de seguridad | `./scripts/copia.sh` |
| Restaurar una copia | `./scripts/restaurar.sh <fichero>` |
| Restablecer la contraseña | `docker compose exec app node backend/src/cli/restablecer-contrasena.ts` |

## Validación por historia

| # | Prueba | Resultado esperado |
|---|--------|--------------------|
| US1 | Abrir `/gestion` sin sesión; fallar 5 veces; entrar tras el bloqueo | Acceso denegado, bloqueo de 15 minutos y entrada |
| US2 | Inscribir a 3 atletas con el teclado y repetir un dorsal | Contadores a 3 y aviso de dorsal repetido |
| US3 | Iniciar el crono, registrar 2 llegadas y recargar | El crono no se detiene y la clasificación se conserva |
| US4 | Cortar la red, inscribir, registrar, recargar y restablecer la red | «Sin conexión», cambios pendientes y, al volver, todo guardado una vez |
| US5 | Abrir la web desde un móvil sin sesión mientras se registra una llegada | Aparece en menos de 10 segundos, como provisional |
| US6 | Cerrar la edición e intentar inscribir | No lo permite y la web la muestra como definitiva |
| US7 | Cambiar la contraseña con otra sesión abierta | La otra sesión se cierra y solo vale la nueva |

## Ensayo antes de la carrera

En el servidor real y con el dispositivo que se usará en meta:

1. Crear una edición de prueba de otro año e inscribir a varios atletas.
2. Iniciar el crono, activar el modo avión, registrar llegadas y recargar la página.
3. Quitar el modo avión y comprobar en la web pública que están todas.
4. Hacer una copia de seguridad, restaurarla y comprobar que los datos coinciden.
5. Restaurar la copia previa al ensayo para retirar los datos de prueba.

# Cobertura: requisitos y pruebas

**Propósito**: comprobar que cada requisito de [spec.md](../spec.md) tiene una prueba automática (SC-008)
**Fecha**: 2026-12-28

Los nombres son los de los ficheros de `shared/test/`, `backend/test/`, `frontend/test/` y `e2e/`.

## Requisitos funcionales

| Requisito | Pruebas |
|-----------|---------|
| FR-001 | backend: esquema (cuenta única); backend: sesion (entra con los datos correctos) |
| FR-002 | backend: proteccion (todas las rutas exigen sesión); e2e: us1-acceso |
| FR-003 | backend: sesion (bloqueo, intentos simultáneos, proxy de confianza); e2e: us1-acceso |
| FR-004 | backend: sesion (dura 7 días desde el último uso) |
| FR-005 | backend: sesion (se cierra en el servidor); e2e: us1-acceso |
| FR-006 | shared: validacion; backend: contrasena; e2e: us7-contrasena |
| FR-007 | backend: contrasena; e2e: us7-contrasena |
| FR-008 | backend: esquema, participantes (una por año); e2e: us6-ediciones |
| FR-009 | backend: cierre; e2e: us2-registro, us6-ediciones |
| FR-010 | shared: aplicar (edición cerrada); backend: cierre |
| FR-011 | backend: cierre; e2e: us6-ediciones |
| FR-012 | frontend: Registro; e2e: us2-registro |
| FR-013 | shared: validacion, aplicar; backend: esquema; e2e: us2-registro |
| FR-014 | frontend: Registro; e2e: us2-registro (20 atletas sin ratón) |
| FR-015 | e2e: us2-registro |
| FR-016 | e2e: us2-registro (lista, corrige y borra) |
| FR-017 | shared: aplicar; backend: participantes; e2e: us3-crono (corregir a un atleta) |
| FR-018 | shared: crono, tiempo; e2e: us3-crono (pausa, reanuda y pone a cero) |
| FR-019 | e2e: us3-crono (sigue tras recargar y tras cerrar la página) |
| FR-020 | e2e: us3-crono (registra llegadas) |
| FR-021 | shared: clasificacion; e2e: us3-crono (guarda lo que marca la pantalla) |
| FR-022 | shared: aplicar; backend: esquema, llegadas; e2e: us3-crono (repetidos y doble pulsación) |
| FR-023 | shared: aplicar; e2e: us3-crono (borra un tiempo) |
| FR-024 | shared: clasificacion; e2e: us3-crono, us5-publico |
| FR-025 | shared: csv (idéntico al de la aplicación original); e2e: us3-crono (descargas) |
| FR-026 | e2e: us2-registro, us3-crono, us6-ediciones |
| FR-027 | e2e: us4-sin-conexion (corte de 30 minutos, con recarga y descarga) |
| FR-028 | frontend: almacen; e2e: us4-sin-conexion (si no puede guardar, avisa) |
| FR-029 | frontend: sincronizacion; backend: participantes (reenvíos); e2e: us4-sin-conexion |
| FR-030 | e2e: us4-sin-conexion, us6-ediciones |
| FR-031 | shared: aplicar; backend: conflictos; e2e: us4-sin-conexion (mismo dorsal) |
| FR-032 | frontend: almacen; e2e: us4-sin-conexion (dorsal que este dispositivo no conoce) |
| FR-033 | backend: conflictos (dos dispositivos a la vez); e2e: us3-crono (otro dispositivo ve el mismo crono) |
| FR-034 | backend: publico; e2e: us5-publico |
| FR-035 | shared: clasificacion; e2e: us5-publico |
| FR-036 | backend: publico (solo los datos permitidos) |
| FR-037 | e2e: us5-publico, us6-ediciones |
| FR-038 | e2e: us5-publico (otros años) |
| FR-039 | e2e: accesibilidad (movimiento reducido); Lo estético lo aprueba el organizador |
| FR-040 | e2e: accesibilidad (contraste y tamaño táctil, en móvil y ordenador) |
| FR-041 | e2e: despliegue (arranca en limpio) |
| FR-042 | e2e: despliegue (copia y restauración) |
| FR-043 | backend: contrasena; e2e: despliegue (restablece la contraseña) |
| FR-044 | shared: validacion; frontend: Registro; e2e: us2-registro, us3-crono, us5-publico |
| FR-045 | e2e: us5-publico (organizadores, colaborador y mascota) |

## Criterios de éxito

| Criterio | Comprobación |
|----------|--------------|
| SC-001 | us2-registro: 20 atletas seguidos sin ratón |
| SC-002 | us3-crono: respuesta en pantalla por debajo de 0,2 s |
| SC-003 | us4-sin-conexion: 20 inscripciones y 50 llegadas durante 30 minutos sin red |
| SC-004 | us3-crono: tiempo guardado y dos dispositivos; frontend: reloj |
| SC-005 | us5-publico: llegada visible en menos de 10 s |
| SC-006 | despliegue: 500 visitantes a la vez y primera visita con 4G simulado |
| SC-007 | Sin medir: se comprueba al instalar en el servidor real (T084) |
| SC-008 | Esta tabla |
| SC-009 | accesibilidad: todas las pantallas, con axe en nivel AA |

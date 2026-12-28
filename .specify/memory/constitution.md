# San Silvestre Purriega Constitution

## Core Principles

### I. El día de la carrera manda

- Las tres pantallas de gestión (Registro, Lista y Crono) MUST conservar la funcionalidad de la
  aplicación original (`index.html`).
- Todo cambio en el comportamiento de esas pantallas MUST consultarse con el organizador antes de
  construirse. Las ideas de mejora se anotan en la especificación como propuestas, no como requisitos.
- Inscribir a un atleta MUST pedir solo dorsal, nombre completo y categoría, y MUST poder hacerse
  entero con el teclado.
- Registrar una llegada MUST requerir solo teclear el dorsal y confirmar.

**Motivo**: la gente se inscribe hasta el último minuto y los corredores no esperan en meta. Cada
campo o toque de más se paga con una cola o con un tiempo mal tomado.

### II. Ningún tiempo se pierde

- Toda inscripción, orden del crono o llegada MUST guardarse en el dispositivo antes de confirmarse
  en pantalla, haya o no conexión.
- Recargar la página, cerrar el navegador o quedarse sin red MUST NOT detener el crono ni borrar datos.
- El tiempo de una llegada MUST ser el del instante en que se registró, no el de su llegada al servidor.
- Reenviar un mismo dato al servidor MUST NOT duplicarlo.
- Un conflicto entre dispositivos MUST mostrarse al organizador; el sistema MUST NOT descartar datos
  en silencio.

**Motivo**: la carrera se corre una vez y en un valle de montaña con cobertura irregular. Un tiempo
perdido no se puede volver a tomar.

### III. Pruebas primero (NO NEGOCIABLE)

- Las pruebas de cada requisito MUST escribirse y fallar antes que el código que lo cumple.
- MUST existir tres niveles: unitarias (reglas de dominio), de integración (API contra un PostgreSQL
  real, no simulado) y de extremo a extremo (la aplicación completa en un navegador).
- Los cortes de red, las recargas y los reenvíos MUST tener pruebas propias de extremo a extremo.
- Un error corregido MUST dejar una prueba que lo habría detectado.
- No se da por terminada una tarea con pruebas en rojo, desactivadas u omitidas.

**Motivo**: no hay ensayo general posible con corredores reales; las pruebas son el ensayo.

### IV. Público para leer, privado para escribir

- La parte pública MUST ser de solo lectura y MUST mostrar únicamente datos de clasificación.
- Toda operación que cambie datos MUST exigir una sesión de administrador comprobada en el servidor.
- Las contraseñas MUST guardarse cifradas con una función de derivación lenta y con sal; MUST NOT
  aparecer en el repositorio, en los registros ni en las respuestas.
- Los intentos de acceso MUST estar limitados y todo el tráfico público MUST ir por HTTPS.

**Motivo**: la web está expuesta en internet y contiene nombres de personas, posiblemente menores.

### V. Sencillez

- El sistema MUST poder desplegarse en una máquina virtual con Docker Compose y un único fichero de
  configuración.
- Una dependencia, servicio o dato personal nuevo MUST justificarse con un requisito escrito en la
  especificación.
- La solución más simple que cumpla los principios I a IV es la que se elige.

**Motivo**: lo mantiene una sola persona y se usa a fondo un día al año.

## Restricciones técnicas y de diseño

- **Base de datos**: PostgreSQL. **Despliegue**: Docker Compose en una máquina virtual.
- **Idioma**: interfaz, mensajes y documentación en español correcto, con tildes y eñes.
- **Identidad**: moderna, divertida y alegre, propia de una San Silvestre en el Valle de Polaciones
  (Cantabria).
- **Legibilidad**: la identidad MUST NOT restar uso a las pantallas de gestión. El contraste MUST
  cumplir WCAG 2.2 AA, los controles táctiles de gestión MUST medir al menos 44 × 44 px y las
  animaciones MUST respetar la preferencia de movimiento reducido.
- **Sin terceros en ejecución**: tipografías, iconos e imágenes MUST servirse desde la propia
  aplicación, para que funcione sin conexión.

## Flujo de trabajo y puertas de calidad

1. Se sigue Spec Kit en orden: constitución, especificación, plan, tareas e implementación.
2. El organizador aprueba la especificación y el plan antes de empezar a implementar.
3. Cada historia de usuario se entrega completa, probada y demostrable por separado.
4. Antes de integrar un cambio MUST pasar: comprobación de tipos, lint, y pruebas unitarias, de
   integración y de extremo a extremo.
5. Antes de cada carrera MUST hacerse un ensayo en el servidor real que incluya un corte de red y la
   restauración de una copia de seguridad.

## Governance

- Esta constitución prevalece sobre cualquier otra práctica del proyecto.
- **Enmiendas**: se proponen por escrito con su motivo, las aprueba el organizador y se aplican en
  este fichero junto con el cambio de versión.
- **Versionado**: MAJOR si se elimina o redefine un principio; MINOR si se añade un principio o una
  sección; PATCH si solo se aclara la redacción.
- **Cumplimiento**: cada plan incluye una comprobación contra estos principios antes de investigar y
  después de diseñar. Una excepción MUST justificarse en la tabla de complejidad del plan.

**Version**: 1.0.0 | **Ratified**: 2026-12-28 | **Last Amended**: 2026-12-28

# Feature Specification: Gestión y clasificaciones de la San Silvestre Purriega

**Feature Branch**: `001-carrera-san-silvestre`

**Created**: 2026-12-28

**Status**: Draft

**Input**: Convertir la aplicación actual de una sola página (`index.html`, con los datos guardados solo
en el navegador) en una aplicación con servidor y base de datos, desplegable con Docker en una máquina
virtual. La parte privada, con un único usuario administrador y contraseña que se pueda cambiar, conserva
las tres pantallas actuales: registro rápido, lista y crono con llegadas. La parte pública muestra las
clasificaciones por año. El diseño es moderno, divertido y alegre, propio de una San Silvestre en el Valle
de Polaciones (Cantabria).

## Clarifications

### Session 2026-12-28

- Q: ¿Qué categorías tiene la carrera? → A: Masculino y Femenino, como en la aplicación actual.
- Q: ¿Qué cobertura habrá en meta? → A: Puede fallar. El trabajo sigue sin conexión y se sincroniza al
  volver la red.
- Q: ¿Cuándo ve el público la clasificación? → A: En directo, marcada como provisional hasta que se cierre
  la carrera.
- Q: ¿Cuándo es la carrera y cómo llegan los inscritos? → A: El 31 de diciembre. Las inscripciones se
  recogen por teléfono en una lista y se meten en tiempo real ese mismo día, hasta el momento de la salida.
- Q: ¿Cómo se ven los dorsales? → A: Con tres cifras como mínimo (000, 001, 010, 100). Por dentro siguen siendo
  números.
- Q: ¿Qué mascota y qué entidades aparecen? → A: La mascota del cartel oficial. Organizan los ayuntamientos de
  Polaciones y Tudanca, y colabora la Asociación PeñaSagra.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Entrar en la parte privada (Priority: P1)

El organizador entra con el usuario administrador y su contraseña. Nadie más puede cambiar datos de la
carrera.

**Why this priority**: la web está expuesta en internet. Sin este control, cualquiera podría alterar la
carrera.

**Independent Test**: se intenta abrir la parte privada sin sesión, con datos erróneos y con los correctos.

**Acceptance Scenarios**:

1. **Given** un visitante sin sesión, **When** abre cualquier pantalla privada, **Then** ve la pantalla de
   acceso y ningún dato de gestión.
2. **Given** la pantalla de acceso, **When** introduce el usuario y la contraseña correctos, **Then** entra
   en Registro de la edición abierta.
3. **Given** la pantalla de acceso, **When** introduce un dato erróneo, **Then** ve un mensaje que no indica
   cuál de los dos ha fallado.
4. **Given** 5 intentos fallidos seguidos desde el mismo origen, **When** lo intenta de nuevo antes de
   15 minutos, **Then** el acceso se rechaza y se le indica que espere.
5. **Given** una sesión iniciada, **When** cierra sesión, **Then** las pantallas privadas dejan de ser
   accesibles en ese dispositivo.

---

### User Story 2 - Inscribir atletas sobre la marcha (Priority: P1)

El día de la carrera, el organizador mete dorsal, nombre completo y categoría de cada atleta, uno detrás de
otro, y puede consultar, corregir o borrar inscritos en la lista.

**Why this priority**: sin inscritos no hay carrera que cronometrar, y se inscribe hasta el último minuto.

**Independent Test**: se inscriben varios atletas seguidos solo con el teclado, se corrige uno, se borra
otro y se comprueban la lista y los contadores.

**Acceptance Scenarios**:

1. **Given** que no hay edición del año en curso, **When** el organizador entra, **Then** se le ofrece
   crearla indicando año y fecha.
2. **Given** la pantalla de Registro, **When** añade dorsal, nombre y categoría válidos, **Then** el atleta
   queda inscrito, el formulario se vacía, el cursor vuelve a Dorsal y suben los contadores.
3. **Given** que falta un dato o el dorsal no es un entero igual o mayor que 0, **When** intenta añadir,
   **Then** ve qué falta y el cursor va a ese campo.
4. **Given** que el dorsal 12 ya está asignado, **When** intenta usarlo de nuevo, **Then** se le avisa y no
   se guarda.
5. **Given** la Lista, **When** la abre, **Then** ve a todos los inscritos ordenados por dorsal.
6. **Given** un inscrito que ya tiene tiempo, **When** corrige su dorsal, nombre o categoría, **Then** el
   cambio se refleja también en la clasificación y el tiempo se conserva.
7. **Given** un inscrito, **When** lo borra y lo confirma, **Then** desaparece junto con su tiempo.

---

### User Story 3 - Cronometrar y registrar llegadas (Priority: P1)

El organizador pone en marcha el crono en la salida y, según entran los corredores, teclea su dorsal para
marcarles el tiempo. La clasificación se ordena sola.

**Why this priority**: es la razón de ser de la aplicación.

**Independent Test**: con atletas inscritos, se inicia el crono, se registran varias llegadas y se
comprueban tiempos, posiciones y descargas.

**Acceptance Scenarios**:

1. **Given** el crono detenido, **When** pulsa Iniciar, **Then** avanza mostrando horas, minutos, segundos y
   décimas.
2. **Given** el crono en marcha, **When** teclea un dorsal inscrito y pulsa Intro o Registrar, **Then** se
   guarda el tiempo de ese instante, se ve el nombre y el tiempo, y el campo queda vacío y listo para el
   siguiente.
3. **Given** un dorsal que no existe o que ya tiene tiempo, **When** lo registra, **Then** ve el motivo, no
   cambia ningún dato y el campo queda listo.
4. **Given** el crono en marcha, **When** recarga la página o cierra y vuelve a abrir el navegador,
   **Then** el crono sigue en marcha con el tiempo correcto.
5. **Given** el crono en marcha, **When** pulsa Pausar y después Iniciar, **Then** continúa desde el tiempo
   pausado.
6. **Given** el crono en cualquier estado, **When** pulsa Reset y lo confirma, **Then** vuelve a cero y las
   llegadas registradas se conservan, como hasta ahora.
7. **Given** varias llegadas, **When** mira la clasificación, **Then** está ordenada por tiempo y destaca a
   los tres primeros.
8. **Given** una llegada errónea, **When** la borra y lo confirma, **Then** el atleta queda sin tiempo y se
   le puede registrar otra vez.
9. **Given** al menos una llegada, **When** descarga la clasificación general, masculina o femenina,
   **Then** obtiene un fichero que se abre en Excel con posición, dorsal, nombre, sexo y tiempo.

---

### User Story 4 - Seguir trabajando sin conexión (Priority: P1)

Si se va la cobertura, el organizador sigue inscribiendo y registrando llegadas como si nada. Cuando
vuelve, los datos se envían solos.

**Why this priority**: la cobertura en meta puede fallar y un tiempo perdido no se recupera.

**Independent Test**: se corta la red con la carrera en marcha, se inscriben atletas y se registran
llegadas, se recarga la página, se restablece la red y se comprueba que todo está en el servidor una sola
vez.

**Acceptance Scenarios**:

1. **Given** un dispositivo con la sesión iniciada, **When** se corta la red, **Then** Registro, Lista y
   Crono siguen funcionando y se ve que está sin conexión y cuántos cambios faltan por enviar.
2. **Given** cambios pendientes sin conexión, **When** recarga la página, **Then** siguen ahí y el crono no
   se ha detenido.
3. **Given** cambios pendientes, **When** vuelve la red, **Then** se envían solos, en orden y sin duplicados,
   y se ve que todo está guardado.
4. **Given** dos dispositivos que dieron el mismo dorsal a personas distintas sin conexión, **When** ambos
   se sincronizan, **Then** no se pierde ninguna inscripción y se pide al organizador que resuelva el
   conflicto.
5. **Given** un dispositivo sin conexión que no conoce un dorsal, **When** lo registra en meta, **Then** se
   le avisa y puede guardar el tiempo igualmente; al sincronizar se asigna al atleta con ese dorsal.
6. **Given** que la sesión ha caducado con cambios pendientes, **When** vuelve la red, **Then** se le pide
   entrar de nuevo y los cambios se conservan y se envían después.

---

### User Story 5 - Consultar las clasificaciones públicas (Priority: P2)

Cualquier persona abre la web, sin registrarse, y ve la clasificación de la carrera de este año en directo o
la de años anteriores.

**Why this priority**: es el valor para corredores, familias y vecinos. La carrera puede celebrarse sin
ella, pero es uno de los objetivos del proyecto.

**Independent Test**: con una edición cerrada y otra en curso, se consultan ambas desde un móvil sin sesión.

**Acceptance Scenarios**:

1. **Given** la web pública, **When** un visitante la abre, **Then** ve la clasificación de la edición más
   reciente y puede cambiar de año.
2. **Given** una edición, **When** elige General, Masculina o Femenina, **Then** ve posición, dorsal, nombre
   y tiempo, con las posiciones calculadas dentro de esa clasificación.
3. **Given** la carrera en curso, **When** se registra una llegada, **Then** aparece sin recargar la página y
   la clasificación se muestra como provisional.
4. **Given** una edición sin llegadas, **When** la abre, **Then** ve un mensaje que lo explica.
5. **Given** un año sin edición, **When** abre su dirección, **Then** ve que no hay datos y un enlace a los
   años disponibles.

---

### User Story 6 - Cerrar la carrera y conservar los años (Priority: P2)

Al terminar, el organizador repasa los tiempos y cierra la edición. Queda como definitiva en la web y el año
siguiente se empieza otra.

**Why this priority**: convierte el resultado provisional en oficial y construye el histórico.

**Independent Test**: se cierra una edición, se comprueba que ya no admite cambios y que se publica como
definitiva, se reabre y se crea la del año siguiente.

**Acceptance Scenarios**:

1. **Given** una edición abierta, **When** la cierra y lo confirma, **Then** deja de admitir cambios y la web
   la muestra como definitiva.
2. **Given** una edición cerrada, **When** la reabre y lo confirma, **Then** vuelve a admitir cambios y a
   mostrarse como provisional.
3. **Given** cambios pendientes en el dispositivo o conflictos sin resolver, **When** intenta cerrar,
   **Then** se le avisa y no se cierra hasta resolverlos.
4. **Given** varias ediciones, **When** elige una en la parte privada, **Then** Registro, Lista y Crono
   muestran solo los datos de ese año.

---

### User Story 7 - Cambiar la contraseña (Priority: P3)

El organizador cambia la contraseña cuando quiere, sin tocar el servidor.

**Why this priority**: es necesaria para el mantenimiento, pero la carrera funciona con la contraseña
inicial.

**Independent Test**: se cambia la contraseña y se comprueba que solo la nueva permite entrar.

**Acceptance Scenarios**:

1. **Given** una sesión iniciada, **When** indica la contraseña actual y una nueva válida dos veces,
   **Then** queda cambiada y se cierran las sesiones de los demás dispositivos.
2. **Given** una contraseña actual errónea, una nueva demasiado corta o dos que no coinciden, **When** lo
   intenta, **Then** ve el motivo y la contraseña no cambia.
3. **Given** que se ha olvidado la contraseña, **When** quien administra el servidor sigue el procedimiento
   documentado, **Then** se fija una nueva y se cierran todas las sesiones.

---

### Edge Cases

- **Crono sin iniciar o en pausa al registrar una llegada**: se guarda el tiempo que marca, como hasta
  ahora. Véase la propuesta B.
- **Misma décima**: se ordena por milisegundos y, si coinciden, por orden de registro.
- **Doble pulsación al registrar**: cuenta como una sola llegada.
- **Dos dispositivos registran al mismo dorsal**: vale el primero que llega al servidor; el otro queda como
  conflicto con ambos tiempos a la vista para que el organizador elija.
- **Dos dispositivos inician el crono**: vale el inicio ya guardado en el servidor; el otro se muestra como
  conflicto.
- **Reloj del dispositivo mal puesto**: el crono se corrige con la hora del servidor en cada sincronización.
- **Dispositivo que nunca ha sincronizado el inicio**: no puede calcular tiempos; muestra el crono como
  detenido y avisa de que necesita conexión.
- **Cambios pendientes de una edición que se cerró desde otro dispositivo**: no se aplican ni se descartan;
  quedan como conflicto hasta reabrir la edición o descartarlos.
- **Cerrar sesión con cambios pendientes**: se avisa de que se perderían y se exige confirmación.
- **Nombres con tildes, eñes, comillas o punto y coma**: se ven y se descargan bien.
- **Dorsal 0**: es válido, como hasta ahora.

## Requirements *(mandatory)*

### Functional Requirements

**Acceso**

- **FR-001**: El sistema MUST tener una única cuenta de administrador, con usuario y contraseña.
- **FR-002**: El sistema MUST impedir ver o cambiar datos de gestión sin una sesión válida.
- **FR-003**: El sistema MUST bloquear durante 15 minutos el acceso desde un origen tras 5 intentos fallidos
  seguidos.
- **FR-004**: La sesión MUST durar 7 días desde el último uso, para no caducar durante la carrera.
- **FR-005**: El administrador MUST poder cerrar la sesión.
- **FR-006**: El administrador MUST poder cambiar la contraseña indicando la actual. La nueva MUST tener al
  menos 10 caracteres.
- **FR-007**: Al cambiar la contraseña, el sistema MUST cerrar las demás sesiones.
- **FR-043**: Si se olvida la contraseña, quien administra el servidor MUST poder restablecerla desde él con un
  procedimiento documentado.

**Ediciones**

- **FR-008**: El sistema MUST organizar los datos en ediciones, una por año como máximo.
- **FR-009**: El administrador MUST poder crear una edición, elegir con cuál trabaja, cerrarla y reabrirla.
- **FR-010**: Una edición cerrada MUST NOT admitir cambios en inscritos, crono ni llegadas.
- **FR-011**: El sistema MUST NOT cerrar una edición con conflictos sin resolver.

**Registro y Lista**

- **FR-012**: El administrador MUST poder inscribir a un atleta con dorsal, nombre completo y categoría
  (Masculino o Femenino), sin ningún otro dato.
- **FR-013**: El dorsal MUST ser un entero igual o mayor que 0 y único dentro de la edición.
- **FR-044**: Todas las pantallas MUST mostrar el dorsal con tres cifras como mínimo (000, 007, 012, 100). Al
  teclearlo, MUST valer con o sin ceros delante. El CSV conserva el formato de FR-025.
- **FR-014**: Tras inscribir, el formulario MUST vaciarse y devolver el cursor a Dorsal. La inscripción
  completa MUST poder hacerse solo con el teclado.
- **FR-015**: La pantalla de Registro MUST mostrar el total de inscritos y el de cada categoría.
- **FR-016**: La Lista MUST mostrar a todos los inscritos por orden de dorsal y permitir editarlos y
  borrarlos.
- **FR-017**: Los cambios en un inscrito MUST reflejarse en su llegada. Borrarlo MUST borrar su tiempo.

**Crono y llegadas**

- **FR-018**: El crono MUST poder iniciarse, pausarse, reanudarse y ponerse a cero, y MUST mostrar horas,
  minutos, segundos y décimas.
- **FR-019**: El crono MUST seguir contando aunque se recargue o se cierre la página.
- **FR-020**: El administrador MUST poder registrar una llegada tecleando el dorsal y confirmando con Intro
  o con un botón.
- **FR-021**: El tiempo MUST ser el del instante de la confirmación, con precisión de milisegundos.
- **FR-022**: Cada atleta MUST tener como máximo una llegada por edición.
- **FR-023**: El administrador MUST poder borrar una llegada.
- **FR-024**: La clasificación MUST ordenarse por tiempo y destacar a los tres primeros.
- **FR-025**: El administrador MUST poder descargar las clasificaciones general, masculina y femenina en
  CSV, con las mismas columnas y el mismo formato que ahora. El nombre del fichero incluye el año.
- **FR-026**: Borrar inscritos, borrar llegadas, poner a cero el crono y cerrar o reabrir una edición MUST
  pedir confirmación.

**Trabajo sin conexión**

- **FR-027**: Registro, Lista, Crono y las descargas MUST funcionar sin conexión en un dispositivo que ya
  haya entrado antes.
- **FR-028**: Cada cambio MUST quedar guardado en el dispositivo antes de confirmarse en pantalla.
- **FR-029**: El sistema MUST enviar los cambios pendientes solo, en orden, y sin duplicarlos aunque se
  reenvíen.
- **FR-030**: Las pantallas privadas MUST mostrar siempre si hay conexión y cuántos cambios faltan por
  enviar.
- **FR-031**: Un cambio que no se pueda aplicar MUST conservarse y mostrarse como conflicto, con las
  opciones para resolverlo.
- **FR-032**: Sin conexión, el sistema MUST permitir guardar el tiempo de un dorsal desconocido, tras avisar.
- **FR-033**: Varios dispositivos MUST poder trabajar a la vez y ver los cambios de los demás cuando haya
  conexión.

**Parte pública**

- **FR-034**: Cualquier visitante MUST poder consultar sin registrarse la clasificación de cada edición,
  eligiendo el año.
- **FR-035**: La clasificación pública MUST poder verse como General, Masculina o Femenina.
- **FR-036**: La parte pública MUST mostrar solo posición, dorsal, nombre, categoría y tiempo de quienes han
  llegado, y MUST NOT permitir ningún cambio.
- **FR-037**: La edición abierta MUST actualizarse sola y mostrarse como provisional; la cerrada, como
  definitiva.
- **FR-038**: Cada año MUST tener una dirección propia que se pueda compartir.

**Diseño y despliegue**

- **FR-039**: La interfaz MUST tener un estilo moderno, divertido y alegre, con motivos de San Silvestre y del
  Valle de Polaciones, y MUST usar la mascota del cartel oficial.
- **FR-045**: La parte pública MUST mostrar quién organiza la carrera (ayuntamientos de Polaciones y Tudanca, con
  su escudo) y quién colabora (Asociación PeñaSagra, con su logo).
- **FR-040**: La interfaz MUST funcionar en móvil, tableta y ordenador. Las pantallas de gestión MUST poder
  leerse a pleno sol y usarse con las manos frías.
- **FR-041**: El sistema MUST desplegarse con Docker en una máquina virtual con un solo comando tras
  rellenar la configuración.
- **FR-042**: El sistema MUST incluir una forma documentada de hacer y restaurar copias de seguridad.

### Key Entities

- **Edición**: la carrera de un año. Tiene año, fecha y estado (abierta o cerrada), y contiene el crono, los
  participantes y las llegadas.
- **Crono**: el reloj de una edición. Tiene estado (detenido, en marcha o en pausa), instante de inicio y
  tiempo acumulado.
- **Participante**: un atleta inscrito en una edición. Tiene dorsal, nombre completo y categoría.
- **Llegada**: el tiempo de un participante en meta. Cada participante tiene una como máximo.
- **Cambio**: una acción hecha en un dispositivo (inscribir, corregir, iniciar, registrar…), con su instante
  y su estado: pendiente, aplicada o en conflicto.
- **Administrador**: la única cuenta con acceso a la parte privada.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El organizador inscribe a un atleta en menos de 10 segundos, y a 20 seguidos sin tocar el
  ratón.
- **SC-002**: Registrar una llegada exige solo el dorsal y una confirmación, y la pantalla responde en menos
  de 0,2 segundos, con o sin conexión.
- **SC-003**: Tras un corte de 30 minutos con 20 inscripciones y 50 llegadas, el 100 % de los datos llega al
  servidor, una sola vez y con el tiempo original.
- **SC-004**: El tiempo guardado difiere como máximo en 0,1 segundos del que marcaba el crono en pantalla, y
  dos dispositivos sincronizados muestran el mismo tiempo con una diferencia máxima de 0,5 segundos.
- **SC-005**: Una llegada sincronizada aparece en la web pública en menos de 10 segundos.
- **SC-006**: 500 personas pueden seguir la clasificación a la vez y cada una ve la página en menos de
  2 segundos con una conexión móvil normal.
- **SC-007**: Alguien con conocimientos básicos de Docker despliega el sistema en una máquina limpia en
  menos de 30 minutos siguiendo la guía.
- **SC-008**: Todos los requisitos funcionales tienen al menos una prueba automática que los comprueba, salvo
  la parte estética de FR-039, que aprueba el organizador.
- **SC-009**: Ninguna pantalla tiene errores de accesibilidad de nivel AA en la comprobación automática.

## Assumptions

- La siguiente carrera es el 31 de diciembre de 2026.
- El volumen es de carrera popular: hasta 500 inscritos por edición.
- Se puede trabajar con uno o con varios dispositivos a la vez (por ejemplo, mesa de inscripción y meta).
- Las inscripciones también funcionan sin conexión, no solo el crono y las llegadas, porque se hacen el mismo
  día y en el mismo lugar.
- La inscripción pública por internet queda fuera de alcance: se sigue recogiendo por teléfono.
- No hay datos de años anteriores que importar. El histórico empieza con la edición de 2026.
- La lista de inscritos sin tiempo no es pública.
- La organización informa a los participantes, o a sus tutores si son menores, de que su nombre y su tiempo
  se publican en internet.
- La máquina virtual tiene acceso a internet y un dominio que apunta a ella.
- El `index.html` actual se conserva sin cambios hasta después de la carrera, como plan de emergencia.

## Propuestas pendientes de consultar (fuera de alcance)

Son ideas que cambian la forma de trabajar actual. No se construyen salvo que el organizador las apruebe.

- **A. Marcar primero, identificar después**: un botón guarda el tiempo en cuanto cruza alguien y el dorsal
  se asigna luego. Ayuda cuando entran varios corredores juntos.
- **B. Avisar si el crono no está en marcha**: hoy, si se registra una llegada con el crono a cero, se guarda
  00:00:00.0 sin avisar.
- **C. Proponer el siguiente dorsal libre**: el campo Dorsal aparece ya relleno y se puede cambiar.

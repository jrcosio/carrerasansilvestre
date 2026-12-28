<p align="center">
  <img src="docs/imagenes/portada.webp" width="100%" alt="San Silvestre Purriega. Valle de Polaciones, Cantabria. 31 de diciembre de 2026. La mascota, un muñeco de nieve con gorro rojo, corre en albarcas delante de Peña Labra.">
</p>

<h1 align="center">Inscripciones, crono y clasificación en directo</h1>

<p align="center">
  La aplicación de la San Silvestre del Valle de Polaciones. Se inscribe hasta el último minuto, se cronometra
  en meta aunque no haya cobertura y todo el mundo sigue la carrera desde el móvil.
</p>

<p align="center">
  <a href="#el-día-de-la-carrera"><b>El día de la carrera</b></a> &nbsp;·&nbsp;
  <a href="#probarla-en-tu-ordenador"><b>Probarla</b></a> &nbsp;·&nbsp;
  <a href="#instalarla-en-el-servidor"><b>Instalarla</b></a> &nbsp;·&nbsp;
  <a href="#copias-de-seguridad"><b>Copias</b></a> &nbsp;·&nbsp;
  <a href="#por-dentro"><b>Por dentro</b></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-12234a?style=flat-square&logo=typescript&logoColor=ffc93c" alt="TypeScript">
  <img src="https://img.shields.io/badge/React-12234a?style=flat-square&logo=react&logoColor=ffc93c" alt="React">
  <img src="https://img.shields.io/badge/Fastify-12234a?style=flat-square&logo=fastify&logoColor=ffc93c" alt="Fastify">
  <img src="https://img.shields.io/badge/PostgreSQL-12234a?style=flat-square&logo=postgresql&logoColor=ffc93c" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Docker-12234a?style=flat-square&logo=docker&logoColor=ffc93c" alt="Docker">
</p>

## Para quien sigue la carrera

Las llegadas aparecen solas, sin recargar la página. Hay clasificación general, masculina y femenina, y cada año
tiene su propia dirección para compartirla. No hace falta registrarse.

<p align="center">
  <img src="docs/imagenes/clasificacion.webp" width="100%" alt="Clasificación de 2026 en un ordenador y en un móvil: podio con dorsal, nombre y tiempo, y debajo el resto de llegadas.">
</p>

## Para quien la organiza

Tres pantallas con usuario y contraseña, pensadas para usarse de pie, con frío y a pleno sol.

<p align="center">
  <img src="docs/imagenes/gestion.webp" width="100%" alt="Tres pantallas de la gestión en el móvil: Registro, con el formulario de inscripción; Crono, con el tiempo en marcha; y Lista, con los participantes.">
</p>

<table>
  <tr>
    <td><b>Sin cobertura, sigue</b></td>
    <td>Cada cambio se guarda primero en el dispositivo y se envía solo al volver la red.</td>
  </tr>
  <tr>
    <td><b>El crono no se pierde</b></td>
    <td>Se puede recargar o cerrar la página: el tiempo sigue contando.</td>
  </tr>
  <tr>
    <td><b>Varios a la vez</b></td>
    <td>Uno inscribe, otro cronometra y todos ven lo mismo. Si algo no encaja, avisa y no borra nada.</td>
  </tr>
  <tr>
    <td><b>Solo con el teclado</b></td>
    <td>Dorsal, Intro, nombre, Intro, <code>M</code> o <code>F</code>, Intro. Y a por el siguiente.</td>
  </tr>
  <tr>
    <td><b>Año tras año</b></td>
    <td>Cada edición queda guardada, y sus clasificaciones se descargan en CSV.</td>
  </tr>
</table>

<sub>Los corredores de las capturas son inventados.</sub>

## El día de la carrera

**1. Antes, con cobertura**

- En cada dispositivo que se vaya a usar, entra en `/gestion` y abre Registro, Lista y Crono. Así la aplicación
  queda guardada en él. En el móvil conviene añadirla a la pantalla de inicio.
- Comprueba que arriba pone «Todo guardado».
- Haz una [copia de seguridad](#copias-de-seguridad).

**2. Durante**

- **Salida**: en Crono, pulsa Iniciar.
- **Meta**: teclea el dorsal y pulsa Intro. El tiempo es el del momento en que pulsas. Vale igual `7` que `007`.
- **Si se va la cobertura**, sigue igual. Arriba verás cuántos cambios faltan por enviar.
- **Si aparece «Resolver 1 conflicto»**, dos dispositivos han guardado datos que no encajan, por ejemplo el mismo
  dorsal para dos personas. No se ha perdido nada: puedes decidirlo cuando haya un hueco.

> [!WARNING]
> No borres los datos del navegador ni cierres la sesión hasta que ponga «Todo guardado».

**3. Después**

- En Ediciones, cierra la carrera. La clasificación pasa de provisional a definitiva.

## Probarla en tu ordenador

Solo hace falta Docker. Copia la configuración:

```bash
cp .env.example .env
```

En `.env`, deja vacío `COMPOSE_PROFILES=` y rellena las dos contraseñas. Después:

```bash
docker compose up -d --build --wait
```

La web queda en <http://localhost:3000> y la gestión en <http://localhost:3000/gestion>, con el usuario `admin` y
la contraseña de `ADMIN_CONTRASENA_INICIAL`.

## Instalarla en el servidor

Hace falta una máquina con Docker, un dominio que apunte a ella y los puertos 80 y 443 abiertos.

```bash
cp .env.example .env
```

Rellena `.env` con el dominio y las dos contraseñas. Después:

```bash
docker compose up -d --build --wait
```

Entra en `https://tu-dominio/gestion` con el usuario `admin` y la contraseña inicial, y cámbiala en Contraseña. El
certificado HTTPS se consigue y se renueva solo.

<details>
<summary><b>Si la máquina ya tiene un proxy con HTTPS</b></summary>

<br>

Deja `COMPOSE_PROFILES=` vacío en `.env` y dirige tu proxy a la aplicación:

- Proxy instalado en la propia máquina: `http://127.0.0.1:3000`.
- Proxy en otro contenedor: conéctalo a la red `sansilvestre_default` y dirígelo a `sansilvestre-app-1:3000`.

El proxy debe enviar la cabecera `X-Forwarded-For` con la dirección del visitante. HTTPS es imprescindible: sin
él, el navegador no permite trabajar sin conexión.

</details>

<details>
<summary><b>Actualizar a una versión nueva</b></summary>

<br>

Descarga los cambios y ejecuta la misma orden:

```bash
docker compose up -d --build --wait
```

En los dispositivos, la versión nueva aparece al cerrar y volver a abrir la aplicación.

</details>

<details>
<summary><b>He olvidado la contraseña</b></summary>

<br>

```bash
docker compose exec app node backend/src/cli/restablecer-contrasena.ts
```

Pide la nueva y cierra todas las sesiones abiertas.

</details>

> [!CAUTION]
> No actualices durante la carrera.

## Copias de seguridad

Hacer una copia, también con la carrera en marcha. Se guarda en `copias/`:

```bash
./scripts/copia.sh
```

Restaurarla. Antes de cambiar nada, guarda otra copia de lo que hay:

```bash
./scripts/restaurar.sh copias/sansilvestre-AAAAMMDD-HHMMSS.dump
```

> [!TIP]
> Para el día de la carrera, esta línea de `crontab -e` hace una copia cada 5 minutos (cambia la ruta):
>
> ```text
> */5 * * * * cd /ruta/de/la/aplicacion && ./scripts/copia.sh >/dev/null
> ```

Las copias no se borran solas y contienen los nombres de los inscritos. Guarda alguna fuera del servidor.

## Por dentro

```mermaid
flowchart LR
  gestion["<b>Gestión</b><br>guarda primero<br>en el dispositivo"]
  publico["<b>Público</b><br>clasificación<br>en directo"]
  caddy["<b>Caddy</b><br>HTTPS"]
  app["<b>Aplicación</b><br>Fastify + React"]
  datos[("<b>PostgreSQL</b>")]

  gestion <-->|"cambios, al haber red"| caddy
  caddy -->|"llegadas"| publico
  caddy <--> app
  app <--> datos

  classDef noche fill:#12234a,stroke:#46547a,color:#ffffff
  classDef bengala fill:#ffc93c,stroke:#ffc93c,color:#12234a
  class gestion,publico bengala
  class caddy,app,datos noche
```

| Carpeta                                     | Qué contiene                                                                                |
| :------------------------------------------ | :------------------------------------------------------------------------------------------ |
| [`shared/`](shared)                         | Las reglas de la carrera, iguales en el navegador y en el servidor                          |
| [`backend/`](backend)                       | La API, con Fastify y PostgreSQL                                                            |
| [`frontend/`](frontend)                     | La web, con React                                                                           |
| [`e2e/`](e2e)                               | Las pruebas de la aplicación entera en un navegador                                         |
| [`specs/`](specs/001-carrera-san-silvestre) | La especificación, el plan y las tareas, con [Spec Kit](https://github.com/github/spec-kit) |

### Desarrollo

Requiere Node 26 y Docker.

```bash
npm install
```

```bash
npm run dev
```

La web queda en <http://localhost:5173> y la gestión en `/gestion`. La contraseña de desarrollo está en
`backend/.env.desarrollo`.

| Orden                                 | Qué hace                                                   |
| :------------------------------------ | :--------------------------------------------------------- |
| `npm run comprobar`                   | Tipos, estilo y todas las pruebas, a la vez                |
| `npm test`                            | Pruebas unitarias y de integración, con un PostgreSQL real |
| `npm run test:e2e`                    | La aplicación entera en un navegador                       |
| `npm run test:despliegue`             | La imagen de Docker, las copias y 500 visitantes a la vez  |
| `npm run carga -- https://tu-dominio` | 500 visitantes contra un servidor real                     |

`index.html` es la versión anterior, que sigue publicada en
<https://jrcosio.github.io/carrerasansilvestre/> hasta que pase la carrera.

<br>

<p align="center">
  <img src="docs/imagenes/entidades.webp" width="100%" alt="Organizan: Ayuntamiento de Polaciones y Ayuntamiento de Tudanca. Colabora: Asociación PeñaSagra, Trail Peñasagra, Corremos por Adriana.">
</p>

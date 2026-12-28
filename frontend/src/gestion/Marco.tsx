import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useOutletContext } from 'react-router';
import type { Vista } from '../datos/almacen.ts';
import { api, ErrorApi } from '../datos/api.ts';
import {
  almacen,
  prepararDispositivo,
  seleccionarEdicion,
  sincronizador,
  useEdiciones,
  useEdicionId,
  useSituacion,
  useVista,
} from '../datos/gestion.ts';
import { instalar } from '../datos/instalacion.ts';
import { cambios, plural } from '../datos/textos.ts';
import { Avisos, avisarError } from '../diseno/avisos.tsx';
import { Vacio } from '../diseno/componentes.tsx';
import { Confirmacion, confirmar } from '../diseno/dialogo.tsx';
import { Acceso } from './Acceso.tsx';
import { EstadoConexion } from './EstadoConexion.tsx';
import { anioActual, NuevaEdicion } from './NuevaEdicion.tsx';

type Fase = 'cargando' | 'fuera' | 'dentro' | 'sin_ediciones' | 'sin_almacen';

/** Lo que se espera al servidor antes de abrir con lo que hay en el dispositivo. */
const ESPERA_ACCESO_MS = 1000;

const comprobarSesion = () =>
  api.sesion().then(
    () => 'valida' as const,
    // Solo un 401 significa que la sesión ya no vale: un fallo del servidor o de la red no cierra nada.
    (e) => (e instanceof ErrorApi && e.http === 401 ? ('caducada' as const) : ('en_duda' as const)),
  );

export const useCarrera = () => useOutletContext<Vista>();

export function Marco() {
  const [fase, setFase] = useState<Fase>('cargando');

  const trabajar = useCallback(async ({ esperarRed = true } = {}) => {
    await almacen.guardarAjuste('haEntrado', true);
    const hayEdicion = await seleccionarEdicion({ esperarRed });
    sincronizador.iniciar();
    setFase(hayEdicion ? 'dentro' : 'sin_ediciones');
  }, []);

  useEffect(() => {
    let vivo = true;

    // Con la sesión caducada solo se sigue si hay cambios por enviar; si no, se borra lo guardado.
    async function caducar() {
      if ((await almacen.pendientes()).length > 0) return trabajar({ esperarRed: false });
      sincronizador.detener();
      await almacen.vaciar();
      setFase('fuera');
    }

    async function abrir() {
      const respuesta = comprobarSesion();
      await prepararDispositivo();
      const haEntrado = (await almacen.leerAjuste('haEntrado')) ?? false;
      const enDuda = new Promise<'en_duda'>((seguir) => setTimeout(seguir, ESPERA_ACCESO_MS, 'en_duda'));
      const sesion = await (haEntrado ? Promise.race([respuesta, enDuda]) : respuesta);
      if (!vivo) return;

      if (sesion === 'caducada') return caducar();
      if (sesion === 'valida') return trabajar();
      if (!haEntrado) return setFase('fuera');
      await trabajar({ esperarRed: false });
      if ((await respuesta) === 'caducada' && vivo) await caducar();
    }

    // Último recurso: que ningún fallo al guardar pase desapercibido.
    const alFallar = (e: PromiseRejectionEvent) => {
      console.error(e.reason);
      avisarError('Este dispositivo no ha podido guardar el último cambio. Repítelo.');
    };
    window.addEventListener('unhandledrejection', alFallar);
    instalar();
    abrir().catch((e) => {
      console.error(e);
      if (vivo) setFase('sin_almacen');
    });
    return () => {
      vivo = false;
      window.removeEventListener('unhandledrejection', alFallar);
      sincronizador.detener();
    };
  }, [trabajar]);

  async function salir() {
    const pendientes = (await almacen.pendientes()).length;
    if (pendientes > 0) {
      const seguro = await confirmar({
        titulo: '¿Salir y perder cambios?',
        texto: `Hay ${cambios(pendientes)} sin enviar al servidor. Si sales ahora, se pierden.`,
        accion: 'Salir y perderlos',
      });
      if (!seguro) return;
    }
    try {
      await api.salir();
    } catch {
      return avisarError('Sin conexión no se puede cerrar la sesión. Inténtalo cuando vuelva la red.');
    }
    sincronizador.detener();
    await almacen.vaciar();
    setFase('fuera');
  }

  return (
    <>
      {fase === 'cargando' && <p className="p-8 text-center text-lg">Abriendo la gestión…</p>}
      {fase === 'sin_almacen' && (
        <Vacio titulo="Este navegador no permite guardar datos">
          La gestión los necesita para no perder nada sin conexión. Abre la página fuera del modo privado o
          con otro navegador.
        </Vacio>
      )}
      {fase === 'fuera' && <Acceso alEntrar={() => void trabajar()} />}
      {fase === 'sin_ediciones' && (
        <Pagina alSalir={salir}>
          <NuevaEdicion titulo="Prepara la carrera de este año" alCrear={() => void trabajar()} />
        </Pagina>
      )}
      {fase === 'dentro' && <Trabajo alSalir={salir} />}
      <Confirmacion />
      <Avisos />
    </>
  );
}

function Trabajo({ alSalir }: { alSalir: () => void }) {
  const edicionId = useEdicionId() ?? null;
  const vista = useVista(edicionId);
  const { red } = useSituacion();

  // Si el servidor ya no reconoce la edición (por ejemplo, tras restaurar una copia), se elige otra.
  useEffect(() => {
    if (red === 'error') void seleccionarEdicion({ esperarRed: true });
  }, [red]);

  return (
    <Pagina alSalir={alSalir} vista={vista ?? undefined} conNavegacion>
      {vista ? (
        <Outlet context={vista} />
      ) : (
        <Vacio
          titulo={red === 'sin_conexion' ? 'Hace falta conexión la primera vez' : 'Cargando la edición…'}
        >
          {red === 'sin_conexion' &&
            'Esta edición todavía no está en el dispositivo. Se abrirá al volver la red.'}
        </Vacio>
      )}
    </Pagina>
  );
}

const PANTALLAS = [
  ['registro', 'Registro'],
  ['lista', 'Lista'],
  ['crono', 'Crono'],
  ['ediciones', 'Ediciones'],
  ['contrasena', 'Contraseña'],
] as const;

function Pagina({
  alSalir,
  vista,
  conNavegacion = false,
  children,
}: {
  alSalir: () => void;
  vista?: Vista | undefined;
  conNavegacion?: boolean;
  children: React.ReactNode;
}) {
  const conflictos = vista?.conflictos.length ?? 0;
  const { pathname } = useLocation();
  const ediciones = useEdiciones();
  const cerrada = vista?.edicion.estado === 'cerrada';
  const ofrecerNueva = cerrada && ediciones && !ediciones.some((e) => e.anio === anioActual());
  return (
    <div className="min-h-dvh pb-24">
      <title>{`Gestión${vista ? ` ${vista.edicion.anio}` : ''} · San Silvestre Purriega`}</title>
      <header className="bg-noche text-white">
        <div className="mx-auto grid max-w-6xl gap-3 px-4 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <p className="font-titular text-xl font-extrabold sm:text-2xl">
              San Silvestre Purriega{' '}
              {vista && <span className="text-bengala tabular-nums">{vista.edicion.anio}</span>}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {conNavegacion && <EstadoConexion pendientes={vista?.pendientes ?? 0} />}
              <button
                type="button"
                onClick={alSalir}
                className="min-h-11 rounded-full px-4 font-semibold text-hielo hover:bg-noche-alta"
              >
                Salir
              </button>
            </div>
          </div>
          {conNavegacion && (
            <nav aria-label="Gestión" className="-mx-4 flex flex-wrap px-1 sm:-mx-5 sm:px-0">
              {PANTALLAS.map(([ruta, texto]) => (
                <NavLink
                  key={ruta}
                  to={`/gestion/${ruta}`}
                  className="flex min-h-12 grow items-center justify-center rounded-t-xl px-1 text-[0.95rem] font-semibold text-hielo hover:text-white aria-[current=page]:bg-nieve aria-[current=page]:text-noche sm:grow-0 sm:px-5 sm:text-lg"
                >
                  {texto}
                </NavLink>
              ))}
            </nav>
          )}
        </div>
      </header>
      <main className="mx-auto grid max-w-6xl gap-5 px-4 pt-6">
        {conflictos > 0 && pathname !== '/gestion/conflictos' && (
          <Link
            to="/gestion/conflictos"
            className="flex min-h-14 items-center justify-between rounded-2xl bg-bengala px-5 py-2 text-lg font-semibold text-noche"
          >
            Resolver {plural(conflictos, 'conflicto', 'conflictos')}
            <span aria-hidden="true">→</span>
          </Link>
        )}
        {ofrecerNueva && pathname !== '/gestion/ediciones' && (
          <Link
            to="/gestion/ediciones"
            className="flex min-h-14 items-center justify-between rounded-2xl bg-bengala px-5 py-2 text-lg font-semibold text-noche"
          >
            Crear la edición de {anioActual()}
            <span aria-hidden="true">→</span>
          </Link>
        )}
        {cerrada && (
          <p className="rounded-2xl bg-hielo px-5 py-4 font-semibold">
            Esta edición está cerrada: se puede consultar, pero no cambiar. Se reabre en Ediciones.
          </p>
        )}
        {children}
      </main>
    </div>
  );
}

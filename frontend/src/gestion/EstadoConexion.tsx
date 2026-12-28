import { useState } from 'react';
import { sincronizador, useSituacion } from '../datos/gestion.ts';
import type { Red } from '../datos/sincronizacion.ts';
import { cambios } from '../datos/textos.ts';
import { Dialogo } from '../diseno/dialogo.tsx';
import { FormularioAcceso } from './FormularioAcceso.tsx';

const TEXTOS: Record<Red, string> = {
  conectando: 'Conectando…',
  conectado: 'Todo guardado',
  sin_conexion: 'Sin conexión',
  sesion_caducada: 'Sesión caducada',
  error: 'No se puede guardar en el servidor',
};

/** Siempre visible: de un vistazo se sabe si los datos han llegado al servidor. */
export function EstadoConexion({ pendientes }: { pendientes: number }) {
  const { red, mensaje } = useSituacion();
  const [entrando, setEntrando] = useState(false);
  const bien = red === 'conectado' || red === 'conectando';
  const enviando = red === 'conectado' && pendientes > 0;
  const texto = enviando ? `Enviando ${cambios(pendientes)}…` : TEXTOS[red];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="status"
        aria-label="Conexión"
        className={`flex min-h-9 items-center gap-2 rounded-full px-4 py-1 text-sm font-semibold ${bien ? 'bg-noche-alta text-white' : 'bg-bengala text-noche'}`}
      >
        <span
          aria-hidden="true"
          className={`size-2.5 rounded-full ${red === 'conectado' ? 'bg-hielo' : bien ? 'bg-pizarra' : 'bg-rojo'}`}
        />
        <span>
          {texto}
          {!bien && pendientes > 0 && ` · ${cambios(pendientes)} por enviar`}
          {red === 'error' && mensaje && ` (${mensaje})`}
        </span>
      </div>
      {red === 'sesion_caducada' && (
        <button
          type="button"
          onClick={() => setEntrando(true)}
          className="min-h-11 rounded-full bg-white px-4 font-semibold text-noche"
        >
          Volver a entrar
        </button>
      )}
      {entrando && (
        <Dialogo titulo="Volver a entrar" alCerrar={() => setEntrando(false)}>
          <FormularioAcceso
            alEntrar={() => {
              setEntrando(false);
              void sincronizador.sincronizar();
            }}
          />
        </Dialogo>
      )}
    </div>
  );
}

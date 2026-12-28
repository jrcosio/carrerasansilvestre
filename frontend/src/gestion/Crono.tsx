import { type Crono as DatosCrono, tiempoCrono } from '@ssp/shared/crono';
import { formatearTiempo } from '@ssp/shared/tiempo';
import { useEffect, useState } from 'react';
import type { Vista } from '../datos/almacen.ts';
import { hacer, reloj, useSituacion } from '../datos/gestion.ts';
import { avisar, avisarError } from '../diseno/avisos.tsx';
import { Boton, Tarjeta } from '../diseno/componentes.tsx';
import { confirmar } from '../diseno/dialogo.tsx';
import { ClasificacionGestion } from './ClasificacionGestion.tsx';
import { RegistrarLlegada } from './RegistrarLlegada.tsx';

const SITUACION = { detenido: 'Detenido', en_marcha: 'En marcha', pausado: 'En pausa' };

export function Crono({ vista }: { vista: Vista }) {
  const cerrada = vista.edicion.estado === 'cerrada';
  return (
    <div className="grid gap-6">
      <Tarjeta>
        <Marcador crono={vista.edicion.crono} />
        {!cerrada && (
          <>
            <Controles vista={vista} />
            <RegistrarLlegada vista={vista} />
          </>
        )}
      </Tarjeta>
      <ClasificacionGestion vista={vista} />
    </div>
  );
}

function Marcador({ crono }: { crono: DatosCrono }) {
  const [texto, setTexto] = useState(() => formatearTiempo(tiempoCrono(crono, reloj.ahora())));
  const { red } = useSituacion();

  useEffect(() => {
    let cuadro = 0;
    const pintar = () => {
      setTexto(formatearTiempo(tiempoCrono(crono, reloj.ahora())));
      if (crono.estado === 'en_marcha') cuadro = requestAnimationFrame(pintar);
    };
    pintar();
    return () => cancelAnimationFrame(cuadro);
  }, [crono]);

  return (
    <div className="rounded-2xl bg-noche px-2 py-6 text-center text-white sm:py-8">
      {/* Cada cifra ocupa un hueco fijo para que los números no bailen. */}
      <div
        role="timer"
        data-tiempo={texto}
        className="font-titular text-[clamp(2.6rem,12vw,7rem)] leading-none font-extrabold"
      >
        {[...texto].map((c, i) => (
          <span
            key={i}
            className={`inline-block text-center ${/\d/.test(c) ? 'w-[0.64em]' : 'w-[0.3em] text-bengala'}`}
          >
            {c}
          </span>
        ))}
      </div>
      <p className="mt-3 text-lg font-semibold text-hielo">{SITUACION[crono.estado]}</p>
      {red === 'sin_conexion' && crono.estado === 'detenido' && (
        <p className="mx-auto mt-2 max-w-md px-4 text-hielo">
          Sin conexión no se sabe si la carrera ya ha empezado en otro dispositivo.
        </p>
      )}
    </div>
  );
}

function Controles({ vista }: { vista: Vista }) {
  const { id, crono } = vista.edicion;

  async function iniciar() {
    const iniciadoEn = new Date(reloj.ahora()).toISOString();
    const cronoId = crono.id ?? crypto.randomUUID();
    const datos = { cronoId, iniciadoEn, acumuladoMs: crono.acumuladoMs };
    const r = await hacer(id, { tipo: 'crono.iniciar', datos }, { hechoEn: iniciadoEn });
    if (r.hecho) avisar(crono.estado === 'pausado' ? 'El crono sigue' : '¡Carrera iniciada!');
    else avisarError('El crono ya está en marcha');
  }

  async function pausar() {
    const acumuladoMs = tiempoCrono(crono, reloj.ahora());
    const r = await hacer(id, { tipo: 'crono.pausar', datos: { cronoId: crono.id as string, acumuladoMs } });
    if (r.hecho) avisar('En pausa');
  }

  async function poneraCero() {
    const seguro = await confirmar({
      titulo: 'Poner el crono a cero',
      texto: 'El crono volverá a 00:00:00.0. Las llegadas ya registradas se conservan.',
      accion: 'Poner a cero',
    });
    if (!seguro) return;
    await hacer(id, { tipo: 'crono.reiniciar', datos: {} });
    avisar('Crono a cero');
  }

  return (
    <div className="mt-4 grid grid-cols-3 gap-3">
      <Boton
        variante="confirmar"
        className="min-h-14 px-2 text-lg"
        disabled={crono.estado === 'en_marcha'}
        onClick={() => void iniciar()}
      >
        Iniciar
      </Boton>
      <Boton
        className="min-h-14 px-2 text-lg"
        disabled={crono.estado !== 'en_marcha'}
        onClick={() => void pausar()}
      >
        Pausar
      </Boton>
      <Boton className="min-h-14 px-2 text-lg" onClick={() => void poneraCero()}>
        Reset
      </Boton>
    </div>
  );
}

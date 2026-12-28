import type { Cambio, EstadoCarrera, Motivo, Participante, Resolucion } from './cambios.ts';
import { CRONO_DETENIDO, type Crono } from './crono.ts';

/**
 * Las reglas de la carrera. Las ejecutan el dispositivo, para funcionar sin conexión, y el servidor, que es
 * quien decide. Nunca modifican el estado recibido.
 */
export type Resultado = { aplicado: true; estado: EstadoCarrera } | { aplicado: false; motivo: Motivo };

export type ResultadoResolucion =
  | { descartado: true }
  | { estado: EstadoCarrera; cambio: Cambio }
  /** `cambio` solo viene si la opción resolvió el motivo original y ha aparecido otro distinto. */
  | { rechazado: Motivo; cambio?: Cambio };

type Permisos = { sustituirTiempo?: boolean; sustituirCrono?: boolean };

export function aplicarCambio(estado: EstadoCarrera, cambio: Cambio, permisos: Permisos = {}): Resultado {
  const { edicion, participantes, llegadas } = estado;
  if (edicion.estado === 'cerrada') return no('edicion_cerrada');

  switch (cambio.tipo) {
    case 'participante.crear': {
      const { participanteId: id, ...resto } = cambio.datos;
      if (dorsalOcupado(participantes, resto.dorsal, id)) return no('dorsal_duplicado');
      const otros = participantes.filter((p) => p.id !== id);
      return si({ ...estado, participantes: [...otros, { id, ...resto }] });
    }

    case 'participante.editar': {
      const { participanteId: id, ...resto } = cambio.datos;
      if (!participantes.some((p) => p.id === id)) return no('participante_no_existe');
      if (dorsalOcupado(participantes, resto.dorsal, id)) return no('dorsal_duplicado');
      return si({ ...estado, participantes: participantes.map((p) => (p.id === id ? { id, ...resto } : p)) });
    }

    case 'participante.borrar': {
      const id = cambio.datos.participanteId;
      return si({
        ...estado,
        participantes: participantes.filter((p) => p.id !== id),
        llegadas: llegadas.filter((l) => l.participanteId !== id),
      });
    }

    case 'crono.iniciar': {
      const { cronoId, iniciadoEn, acumuladoMs } = cambio.datos;
      const { crono } = edicion;
      const libre = crono.estado === 'detenido' || (crono.estado === 'pausado' && crono.id === cronoId);
      if (!libre && !permisos.sustituirCrono) return no('crono_ya_en_marcha');
      return conCrono(estado, { estado: 'en_marcha', id: cronoId, iniciadoEn, acumuladoMs });
    }

    case 'crono.pausar': {
      const { cronoId, acumuladoMs } = cambio.datos;
      if (edicion.crono.estado !== 'en_marcha' || edicion.crono.id !== cronoId) return no('crono_distinto');
      return conCrono(estado, { estado: 'pausado', id: cronoId, iniciadoEn: null, acumuladoMs });
    }

    case 'crono.reiniciar':
      return conCrono(estado, CRONO_DETENIDO);

    case 'llegada.registrar': {
      const d = cambio.datos;
      const p = d.participanteId
        ? participantes.find((x) => x.id === d.participanteId)
        : participantes.find((x) => x.dorsal === d.dorsal);
      if (!p) return no(d.participanteId ? 'participante_no_existe' : 'dorsal_desconocido');
      if (!permisos.sustituirTiempo) {
        if (llegadas.some((l) => l.participanteId === p.id)) return no('llegada_duplicada');
        if (d.cronoId !== null && d.cronoId !== edicion.crono.id) return no('crono_distinto');
      }
      const nueva = {
        id: d.llegadaId,
        participanteId: p.id,
        tiempoMs: d.tiempoMs,
        registradaEn: cambio.hechoEn,
      };
      return si({ ...estado, llegadas: [...llegadas.filter((l) => l.participanteId !== p.id), nueva] });
    }

    case 'llegada.borrar':
      return si({ ...estado, llegadas: llegadas.filter((l) => l.id !== cambio.datos.llegadaId) });
  }
}

/** Aplica la decisión del organizador sobre un cambio que quedó en conflicto. */
export function resolverConflicto(
  estado: EstadoCarrera,
  cambio: Cambio,
  motivo: Motivo,
  resolucion: Resolucion,
): ResultadoResolucion {
  const intentar = (nuevo: Cambio, permisos?: Permisos): ResultadoResolucion => {
    const r = aplicarCambio(estado, nuevo, permisos);
    if (r.aplicado) return { estado: r.estado, cambio: nuevo };
    return r.motivo === motivo ? { rechazado: motivo } : { rechazado: r.motivo, cambio: nuevo };
  };

  switch (resolucion.opcion) {
    case 'descartar':
      return { descartado: true };

    case 'reintentar':
      if (motivo === 'edicion_cerrada') return intentar(cambio);
      break;

    case 'cambiar_dorsal':
      if (cambio.tipo === 'participante.crear' || cambio.tipo === 'participante.editar') {
        return intentar({ ...cambio, datos: { ...cambio.datos, dorsal: resolucion.dorsal } } as Cambio);
      }
      break;

    case 'asignar_dorsal':
      if (cambio.tipo === 'llegada.registrar') {
        const datos = { ...cambio.datos, participanteId: null, dorsal: resolucion.dorsal };
        return intentar({ ...cambio, datos });
      }
      break;

    case 'usar_este_tiempo':
      if (cambio.tipo === 'llegada.registrar') return intentar(cambio, { sustituirTiempo: true });
      break;

    case 'recalcular': {
      const { crono } = estado.edicion;
      const sinPausas = crono.estado === 'en_marcha' && crono.acumuladoMs === 0 && crono.iniciadoEn !== null;
      if (cambio.tipo === 'llegada.registrar' && motivo === 'crono_distinto' && sinPausas) {
        const tiempoMs = Math.max(0, Date.parse(cambio.hechoEn) - Date.parse(crono.iniciadoEn as string));
        return intentar({ ...cambio, datos: { ...cambio.datos, cronoId: crono.id, tiempoMs } });
      }
      break;
    }

    case 'usar_este_inicio':
      if (cambio.tipo === 'crono.iniciar') return intentar(cambio, { sustituirCrono: true });
      break;
  }
  return { rechazado: motivo };
}

const si = (estado: EstadoCarrera): Resultado => ({ aplicado: true, estado });
const no = (motivo: Motivo): Resultado => ({ aplicado: false, motivo });

const dorsalOcupado = (participantes: Participante[], dorsal: number, salvoId: string) =>
  participantes.some((p) => p.dorsal === dorsal && p.id !== salvoId);

const conCrono = (estado: EstadoCarrera, crono: Crono): Resultado =>
  si({ ...estado, edicion: { ...estado.edicion, crono } });

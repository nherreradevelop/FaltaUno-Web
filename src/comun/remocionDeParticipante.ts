import { ErrorApi } from '../api/cliente';

/** CU31: largo máximo del motivo opcional (acordado con el equipo; la API valida lo mismo). */
export const LARGO_MAXIMO_MOTIVO_REMOCION = 200;

/** CU31 pasos 3 y 9, E1, E2 y ER1: textos acordados con el equipo. */
export const MENSAJES_REMOCION = {
  removido: (nombre: string) => `${nombre} ya no forma parte de la actividad.`,
  yaNoParticipa: 'Esta persona ya no forma parte de la actividad.',
  noAdmiteCambios: 'Ya no es posible remover participantes de esta actividad.',
  falla: 'No pudimos remover al participante. Probá de nuevo.',
} as const;

/** CU31 paso 3: título de la confirmación. */
export function tituloDeRemocion(nombre: string): string {
  return `¿Remover a ${nombre}?`;
}

/** CU31 paso 3 y RN4: avisa qué invitados externos se quitan junto con el participante; null si no trae ninguno. */
export function textoDeInvitadosARemover(invitados: string[]): string | null {
  if (invitados.length === 0) {
    return null;
  }
  return `También se van a quitar sus invitados: ${unirConY(invitados)}.`;
}

/** Pasos 3 y 4: el motivo es opcional; vacío o solo con espacios se envía como null. */
export function motivoParaEnviar(texto: string): string | null {
  const motivo = texto.trim();
  return motivo === '' ? null : motivo;
}

/**
 * Cómo terminó el intento. "cerrar" indica si la confirmación se cierra (y se recarga la actividad) o queda abierta
 * con lo que escribió el organizador para reintentar (ER1).
 */
export type ResultadoDeRemocion =
  | { tipo: 'removido'; mensaje: string; cerrar: true } // FP paso 9
  | { tipo: 'yaNoParticipa'; mensaje: string; cerrar: true } // E1: se actualiza la lista
  | { tipo: 'noAdmiteCambios'; mensaje: string; cerrar: true } // E2: la opción deja de mostrarse al recargar
  | { tipo: 'noDisponible'; mensaje: string; cerrar: true } // la actividad ya no existe: el detalle vuelve al inicio
  | { tipo: 'sesionVencida'; cerrar: true } // el cliente HTTP ya cerró la sesión y el router lleva al login
  | { tipo: 'falla'; mensaje: string; cerrar: false }; // ER1: no cambió nada y se puede reintentar

/** Los resultados que cierran la confirmación: el detalle muestra el aviso y se recarga. */
export type ResultadoDeRemocionCerrada = Exclude<ResultadoDeRemocion, { cerrar: false }>;

/** CU31 pasos 4 a 9: pide la remoción y traduce la respuesta a lo que tiene que mostrar la pantalla. */
export async function removerConResultado(remover: () => Promise<unknown>, nombre: string): Promise<ResultadoDeRemocion> {
  try {
    await remover();
    return { tipo: 'removido', mensaje: MENSAJES_REMOCION.removido(nombre), cerrar: true };
  } catch (error) {
    return clasificarErrorDeRemocion(error);
  }
}

function clasificarErrorDeRemocion(error: unknown): ResultadoDeRemocion {
  if (!(error instanceof ErrorApi) || error.esFallaTecnica()) {
    // ER1. Si se perdió la respuesta y la remoción sí se aplicó, el reintento responde E1 y la lista se actualiza
    return { tipo: 'falla', mensaje: MENSAJES_REMOCION.falla, cerrar: false };
  }
  if (error.estado === 401) {
    return { tipo: 'sesionVencida', cerrar: true };
  }
  if (error.codigo === 'PARTICIPANTE_NO_ENCONTRADO') {
    return { tipo: 'yaNoParticipa', mensaje: MENSAJES_REMOCION.yaNoParticipa, cerrar: true };
  }
  if (error.codigo === 'ACTIVIDAD_NO_ADMITE_CAMBIOS' || error.codigo === 'SOLO_ORGANIZADOR') {
    return { tipo: 'noAdmiteCambios', mensaje: MENSAJES_REMOCION.noAdmiteCambios, cerrar: true };
  }
  if (error.codigo === 'ACTIVIDAD_NO_DISPONIBLE') {
    return { tipo: 'noDisponible', mensaje: error.message, cerrar: true };
  }
  return { tipo: 'falla', mensaje: MENSAJES_REMOCION.falla, cerrar: false };
}

function unirConY(nombres: string[]): string {
  if (nombres.length === 1) {
    return nombres[0];
  }
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

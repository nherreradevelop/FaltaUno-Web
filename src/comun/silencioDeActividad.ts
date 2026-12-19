import { ErrorApi } from '../api/cliente';

/** CU20 FP paso 7 y A1 paso 4: confirmación de cada cambio (textos acordados con el equipo). */
export const MENSAJES_SILENCIO = {
  silenciada: 'Silenciaste esta actividad. No vas a recibir notificaciones.',
  reactivada: 'Reactivaste las notificaciones de esta actividad.',
  /** ER2: no se pudo confirmar el resultado. */
  sinConfirmar: 'No pudimos confirmar el cambio. Revisá tu conexión y probá de nuevo.',
} as const;

/** Cómo terminó un intento de cambiar el silencio. Cada caso corresponde a un flujo de la ficha. */
export type ResultadoDelSilencio =
  | { tipo: 'confirmado'; silenciada: boolean } // FP paso 7, A1 paso 4, o ER2 cuando la consulta muestra que se aplicó
  | { tipo: 'noAplicado'; silenciada: boolean } // ER2: la consulta muestra que no se aplicó; se puede volver a pedir
  | { tipo: 'sinConfirmar' } // ER2: no hay forma de saber el resultado; no se afirma ningún estado
  | { tipo: 'rechazado'; mensaje: string } // ER2: el backend confirmó que no se guardó; se conserva lo anterior
  | { tipo: 'noDisponible'; mensaje: string } // E2
  | { tipo: 'sesionVencida' }; // E1: el cliente HTTP ya cerró la sesión y el layout lleva al login

interface Dependencias {
  /** PUT /api/actividades/:id/silencio */
  guardar: (silenciada: boolean) => Promise<{ silenciada: boolean }>;
  /** ER2: la preferencia guardada, leída del detalle (null si el usuario ya no participa). */
  consultarGuardada: () => Promise<boolean | null>;
}

/** CU20 FP pasos 4 a 7, A1 y ER2: pide el cambio y, si se pierde la respuesta, consulta qué quedó guardado. */
export async function cambiarSilencioConVerificacion(
  deseada: boolean,
  dependencias: Dependencias,
): Promise<ResultadoDelSilencio> {
  try {
    const guardada = await dependencias.guardar(deseada);
    return { tipo: 'confirmado', silenciada: guardada.silenciada };
  } catch (error) {
    if (!(error instanceof ErrorApi)) {
      return verificarGuardada(deseada, dependencias);
    }
    if (error.codigo === 'ACTIVIDAD_NO_DISPONIBLE') {
      return { tipo: 'noDisponible', mensaje: error.message };
    }
    if (error.estado === 401) {
      return { tipo: 'sesionVencida' };
    }
    // Estado 0: no llegó la respuesta, el cambio pudo haberse aplicado o no
    if (error.estado === 0) {
      return verificarGuardada(deseada, dependencias);
    }
    return { tipo: 'rechazado', mensaje: error.message };
  }
}

/** ER2 pasos 3 y 4: el estado que se muestra sale de lo que confirmó la API. */
async function verificarGuardada(deseada: boolean, dependencias: Dependencias): Promise<ResultadoDelSilencio> {
  let guardada: boolean | null;
  try {
    guardada = await dependencias.consultarGuardada();
  } catch {
    return { tipo: 'sinConfirmar' };
  }
  if (guardada === null) {
    return { tipo: 'sinConfirmar' };
  }
  if (guardada === deseada) {
    return { tipo: 'confirmado', silenciada: guardada };
  }
  return { tipo: 'noAplicado', silenciada: guardada };
}

import type { RelacionDeAmistad } from '../api/tipos';

/** CU06: lo que muestra la lista. Amigos es una sección; Recibidas y Enviadas son las dos pestañas de Solicitudes. */
export type PestanaDeAmigos = 'amigos' | 'recibidas' | 'enviadas';

/** Secciones de arriba de la pantalla. */
export type SeccionDeAmigos = 'amigos' | 'solicitudes';

export const SECCIONES_DE_AMIGOS: readonly { seccion: SeccionDeAmigos; etiqueta: string }[] = [
  { seccion: 'amigos', etiqueta: 'Amigos' },
  { seccion: 'solicitudes', etiqueta: 'Solicitudes' },
];

export type PestanaDeSolicitudes = Exclude<PestanaDeAmigos, 'amigos'>;

/** Pestañas de la sección Solicitudes. La primera es la que se abre al elegir la sección. */
export const PESTANAS_DE_SOLICITUDES: readonly { pestana: PestanaDeSolicitudes; etiqueta: string }[] = [
  { pestana: 'recibidas', etiqueta: 'Recibidas' },
  { pestana: 'enviadas', etiqueta: 'Enviadas' },
];

export const RUTA_AMIGOS = '/amigos';

/** CU40 V3: la notificación de solicitud recibida abre esta pestaña. */
export const RUTA_SOLICITUDES_RECIBIDAS = `${RUTA_AMIGOS}?pestana=recibidas`;

/** La pestaña puede venir como parámetro (?pestana=), así la notificación abre "Recibidas". */
export function pestanaDesdeLaUrl(valor: string | null): PestanaDeAmigos {
  const encontrada = PESTANAS_DE_SOLICITUDES.find(({ pestana }) => pestana === valor);
  return encontrada ? encontrada.pestana : 'amigos';
}

/** Sección a la que pertenece lo que se está mostrando. */
export function seccionDePestana(pestana: PestanaDeAmigos): SeccionDeAmigos {
  if (pestana === 'amigos') return 'amigos';
  return 'solicitudes';
}

/**
 * Título de la sección Solicitudes y de la pestaña Recibidas con la cantidad pendiente (CU06 RN9),
 * para verla sin tener que abrirlas.
 */
export function etiquetaConPendientes(
  clave: SeccionDeAmigos | PestanaDeAmigos,
  etiqueta: string,
  recibidasPendientes: number,
): string {
  const muestraPendientes = clave === 'solicitudes' || clave === 'recibidas';
  if (muestraPendientes && recibidasPendientes > 0) return `${etiqueta} (${recibidasPendientes})`;
  return etiqueta;
}

/** Textos al usuario (CU06 V2). Los que la ficha no fija se acordaron al implementar. */
export const MENSAJES_AMIGOS = {
  vacio: {
    amigos: 'Todavía no tenés amigos. Podés agregar amigos desde el perfil de otros usuarios.',
    recibidas: 'No tenés solicitudes de amistad pendientes.',
    enviadas: 'No tenés solicitudes enviadas sin responder.',
  } satisfies Record<PestanaDeAmigos, string>,
  errorAlCargar: 'No pudimos cargar la lista. Probá de nuevo.',
  // ER1: la operación no pudo completarse y el usuario puede intentar nuevamente
  errorAlOperar: 'No pudimos completar la operación. Probá de nuevo.',
  solicitudEnviada: (nombre: string) => `Le enviaste una solicitud de amistad a ${nombre}.`, // FP paso 6
  solicitudAceptada: (nombre: string) => `Ahora sos amigo de ${nombre}.`, // A1
  solicitudRechazada: (nombre: string) => `Rechazaste la solicitud de ${nombre}.`, // A2
  solicitudCancelada: (nombre: string) => `Cancelaste la solicitud a ${nombre}.`, // A4
  amigoEliminado: (nombre: string) => `${nombre} ya no está en tus amigos.`, // A3
  confirmarEliminar: (nombre: string) => `¿Eliminar a ${nombre} de tus amigos? Van a dejar de figurar como amigos para los dos.`, // A3 paso 3
  quiereSerTuAmigo: (nombre: string) => `${nombre} quiere ser tu amigo`, // RN6
} as const;

/** Texto del botón de eliminar en el diálogo: repite la acción (guía, Acciones destructivas). */
export const TEXTO_CONFIRMAR_ELIMINAR = 'Eliminar amigo';

/**
 * Qué mostrar ante un error de una operación sobre la amistad.
 * Los errores esperados (E1, E2, solicitud que ya no está) traen el mensaje de la API; las fallas técnicas,
 * el de ER1. recargar indica que la pantalla tiene que volver a pedir los datos porque cambiaron.
 */
export function clasificarErrorDeAmistad(error: unknown): { mensaje: string; recargar: boolean } {
  // Se revisa por su forma (ErrorApi): así este módulo no depende del cliente HTTP y se prueba sin Vite
  const estado = typeof error === 'object' && error !== null && 'estado' in error ? Number(error.estado) : 0;
  const mensaje = error instanceof Error ? error.message : '';
  const esErrorEsperado = estado >= 400 && estado < 500 && estado !== 401 && mensaje !== '';
  if (esErrorEsperado) {
    // 404 y 409: alguien cambió la relación mientras tanto; 429 (E2): el límite de solicitudes
    return { mensaje, recargar: estado === 404 || estado === 409 };
  }
  return { mensaje: MENSAJES_AMIGOS.errorAlOperar, recargar: false };
}

/** Lo que muestra el perfil de otro usuario según la relación (CU06 RN6, CU04 V4 RN8). */
export type OpcionDeAmistad =
  { tipo: 'agregar' } | { tipo: 'enviada'; solicitudId: string } | { tipo: 'recibida'; solicitudId: string } | { tipo: 'amigos' };

export function opcionDeAmistad(relacion: RelacionDeAmistad, solicitudId: string | null): OpcionDeAmistad {
  if (relacion === 'amigos') return { tipo: 'amigos' };
  if (relacion === 'solicitudEnviada' && solicitudId) return { tipo: 'enviada', solicitudId };
  if (relacion === 'solicitudRecibida' && solicitudId) return { tipo: 'recibida', solicitudId };
  return { tipo: 'agregar' };
}

/** Saca de la lista el elemento que se acaba de responder, cancelar o eliminar, sin volver a pedir la página. */
export function quitarDeLaLista<T>(lista: T[], esElQueSeQuita: (elemento: T) => boolean): T[] {
  return lista.filter((elemento) => !esElQueSeQuita(elemento));
}

/** Agrega la página siguiente ("Ver más") sin duplicar lo que ya estaba (la lista pudo cambiar entre páginas). */
export function agregarPagina<T>(lista: T[], nuevos: T[], clave: (elemento: T) => string): T[] {
  const presentes = new Set(lista.map(clave));
  return [...lista, ...nuevos.filter((elemento) => !presentes.has(clave(elemento)))];
}

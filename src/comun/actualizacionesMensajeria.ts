import { Observable } from './observable';

interface Canal {
  on(evento: string, fn: (datos?: unknown) => void): unknown;
  off(evento: string, fn: (datos?: unknown) => void): unknown;
}
const cambios = new Observable<string>(() => console.warn('No se pudo actualizar la mensajería.'));
/** Observer: qué conversación cambió, para poder avisar un mensaje nuevo. */
const conversaciones = new Observable<{ usuarioId: string; conversacionId: string }>(() =>
  console.warn('No se pudo mostrar el aviso de un mensaje.'),
);
export const refrescarMensajeria = (usuarioId: string): void => cambios.notificar(usuarioId);

/** CU07: una invalidación sin contenido privado; la sesión y la pertenencia se comprueban al consultar HTTP. */
export function conectarActualizacionesMensajeria(canal: Canal, usuarioId: string): () => void {
  const recibir = () => refrescarMensajeria(usuarioId);
  const recibirCambio = (datos?: unknown) => {
    recibir();
    const conversacionId = leerConversacionId(datos);
    if (conversacionId !== null) conversaciones.notificar({ usuarioId, conversacionId });
  };
  canal.on('mensajeria:actualizada', recibirCambio);
  canal.on('connect', recibir);
  return () => {
    canal.off('mensajeria:actualizada', recibirCambio);
    canal.off('connect', recibir);
  };
}

function leerConversacionId(datos: unknown): string | null {
  if (typeof datos !== 'object' || datos === null || !('conversacionId' in datos)) return null;
  return typeof datos.conversacionId === 'string' ? datos.conversacionId : null;
}

/** Avisa el id de cada conversación que cambió en la sesión de ese usuario. */
export function suscribirConversacionesActualizadas(
  usuarioId: string,
  alCambiar: (conversacionId: string) => void | Promise<void>,
): () => void {
  return conversaciones.suscribir((cambio) => {
    if (cambio.usuarioId === usuarioId) return alCambiar(cambio.conversacionId);
  });
}

export function suscribirMensajeria(usuarioId: string, actualizar: () => void): () => void {
  let vigente = true;
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const desconectar = cambios.suscribir((id) => {
    if (!vigente || id !== usuarioId || temporizador) return;
    temporizador = setTimeout(() => {
      temporizador = undefined;
      if (vigente) actualizar();
    }, 80);
  });
  return () => {
    vigente = false;
    desconectar();
    clearTimeout(temporizador);
  };
}

import { Observable } from './observable';

interface Canal {
  on(evento: string, escuchar: (datos?: unknown) => void): unknown;
  off(evento: string, escuchar: (datos?: unknown) => void): unknown;
}

const cambios = new Observable<{ usuarioId: string; actividadId: string | null }>(() =>
  console.warn('No se pudo actualizar el chat de la actividad.'),
);

/** CU16 RNF-21: comparte el socket autenticado; los mensajes se vuelven a consultar por HTTP. */
export function conectarActualizacionesChatActividad(canal: Canal, usuarioId: string): () => void {
  const recibir = (datos?: unknown) => {
    if (typeof datos !== 'object' || datos === null || !('actividadId' in datos)) return;
    if (typeof datos.actividadId === 'string') cambios.notificar({ usuarioId, actividadId: datos.actividadId });
  };
  const reconectar = () => cambios.notificar({ usuarioId, actividadId: null });
  canal.on('chatActividad:actualizada', recibir);
  canal.on('connect', reconectar);
  return () => {
    canal.off('chatActividad:actualizada', recibir);
    canal.off('connect', reconectar);
  };
}

export function suscribirChatActividad(usuarioId: string, actividadId: string, recargar: () => void): () => void {
  return cambios.suscribir((cambio) => {
    if (cambio.usuarioId === usuarioId && (cambio.actividadId === null || cambio.actividadId === actividadId)) recargar();
  });
}

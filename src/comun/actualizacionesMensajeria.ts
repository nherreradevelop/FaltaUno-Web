import { Observable } from './observable';

interface Canal {
  on(evento: string, fn: () => void): unknown;
  off(evento: string, fn: () => void): unknown;
}
const cambios = new Observable<string>(() => console.warn('No se pudo actualizar la mensajería.'));
export const refrescarMensajeria = (usuarioId: string): void => cambios.notificar(usuarioId);

/** CU07: una invalidación sin contenido privado; la sesión y la pertenencia se comprueban al consultar HTTP. */
export function conectarActualizacionesMensajeria(canal: Canal, usuarioId: string): () => void {
  const recibir = () => refrescarMensajeria(usuarioId);
  canal.on('mensajeria:actualizada', recibir);
  canal.on('connect', recibir);
  return () => {
    canal.off('mensajeria:actualizada', recibir);
    canal.off('connect', recibir);
  };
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

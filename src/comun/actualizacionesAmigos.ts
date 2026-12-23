import { Observable } from './observable';

interface CanalDeAmigos {
  on(evento: string, escuchar: (datos: unknown) => void): unknown;
  off(evento: string, escuchar: (datos: unknown) => void): unknown;
}

/** Mismo nombre que usa la API (amigos.eventos.ts). El evento no trae datos: cada pantalla vuelve a consultar. */
export const EVENTO_AMIGOS_ACTUALIZADOS = 'amigos:actualizados';

/** Observer: avisa a la pantalla Amigos y al indicador del encabezado que algo cambió (CU06, A1 paso 7 y RN9). */
const cambios = new Observable<void>((error) => console.error('Falló la actualización de Amigos', error));

/**
 * CU06: reutiliza el socket de la sesión. La API avisa cuando otro usuario envía, acepta, rechaza, cancela o elimina,
 * y al reconectar se vuelve a consultar por si hubo cambios mientras la conexión estaba caída.
 */
export function conectarActualizacionesDeAmigos(canal: CanalDeAmigos): () => void {
  const avisar = () => refrescarAmigos();
  canal.on(EVENTO_AMIGOS_ACTUALIZADOS, avisar);
  canal.on('connect', avisar);
  return () => {
    canal.off(EVENTO_AMIGOS_ACTUALIZADOS, avisar);
    canal.off('connect', avisar);
  };
}

/** También se llama al volver a la ventana y después de cada operación propia. */
export function refrescarAmigos(): void {
  cambios.notificar();
}

/** Agrupa los avisos cercanos en un solo refresco; al desmontar cancela el que todavía no empezó. */
export function suscribirActualizacionDeAmigos(recargar: () => void): () => void {
  let vigente = true;
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const desconectar = cambios.suscribir(() => {
    if (!vigente || temporizador) return;
    temporizador = setTimeout(() => {
      temporizador = undefined;
      if (vigente) recargar();
    }, 100);
  });
  return () => {
    vigente = false;
    desconectar();
    clearTimeout(temporizador);
  };
}

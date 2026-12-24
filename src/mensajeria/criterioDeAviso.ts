import type { ConversacionChat, MensajeChat } from '../api/mensajeria';

/** Se avisa solo lo que acaba de llegar: un cambio en una conversación vieja (por ejemplo, una lectura) no es un aviso. */
const ANTIGUEDAD_MAXIMA_MS = 60 * 1000;

/**
 * CU07 FP paso 7: el mensaje que hay que avisar, o null. La API avisa que una conversación cambió, sin decir por qué
 * (también por mensajes propios y lecturas), así que se decide con lo que devolvió la consulta.
 */
export function mensajeParaAvisar(
  conversacion: ConversacionChat,
  yaAvisados: ReadonlySet<string>,
  ahora = Date.now(),
): MensajeChat | null {
  const mensaje = conversacion.ultimoMensaje;
  if (mensaje === null || mensaje.esPropio || !conversacion.sinLeer) return null;
  if (yaAvisados.has(mensaje.id)) return null;
  const antiguedad = Math.abs(ahora - new Date(mensaje.enviadoEn).getTime());
  return antiguedad <= ANTIGUEDAD_MAXIMA_MS ? mensaje : null;
}

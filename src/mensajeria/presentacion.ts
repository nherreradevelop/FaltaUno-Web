import type { MensajeChat } from '../api/mensajeria';
import { esHoyEnUruguay, formatearDia, formatearHora, ZONA_HORARIA } from '../comun/formato';

/** CU07: cómo se muestran los mensajes. La misma copia está en web y mobile; no depende de la plataforma. */

const DIA_MS = 24 * 60 * 60 * 1000;
const DIAS_CON_NOMBRE = 6;
/** El contador solo aparece cuando quedan pocos caracteres. */
const CARACTERES_DE_AVISO = 200;

export const MENSAJE_FALLO_DE_ENVIO = 'No pudimos enviar el mensaje. Tu texto sigue acá.';

function conMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Si la fecha cae tantos días antes que hoy, según el calendario de Uruguay (sin horario de verano). */
function fueHace(dias: number, fechaIso: string, ahora: Date): boolean {
  return esHoyEnUruguay(fechaIso, new Date(ahora.getTime() - dias * DIA_MS));
}

/** Fecha corta de la lista de conversaciones: "18:42", "Ayer", "Lunes" o "18 dic". */
export function fechaDeConversacion(fechaIso: string, ahora = new Date()): string {
  if (esHoyEnUruguay(fechaIso, ahora)) return formatearHora(fechaIso);
  if (fueHace(1, fechaIso, ahora)) return 'Ayer';
  const fecha = new Date(fechaIso);
  for (let dias = 2; dias <= DIAS_CON_NOMBRE; dias++) {
    if (fueHace(dias, fechaIso, ahora)) {
      return conMayuscula(fecha.toLocaleDateString('es-UY', { weekday: 'long', timeZone: ZONA_HORARIA }));
    }
  }
  return fecha
    .toLocaleDateString('es-UY', { day: 'numeric', month: 'short', timeZone: ZONA_HORARIA })
    .replace(/\./g, '')
    .replace(' de ', ' ');
}

/** Separador entre los mensajes de distintos días: "Hoy", "Ayer" o "Lunes 21 de diciembre". */
export function etiquetaDelDia(fechaIso: string, ahora = new Date()): string {
  if (esHoyEnUruguay(fechaIso, ahora)) return 'Hoy';
  if (fueHace(1, fechaIso, ahora)) return 'Ayer';
  return conMayuscula(formatearDia(fechaIso));
}

export interface FilaDeMensaje {
  mensaje: MensajeChat;
  /** Texto del separador que va arriba, si es el primer mensaje del día. */
  separador: string | null;
  /** Último de una tanda seguida de la misma persona: es el que muestra la hora. */
  cierraTanda: boolean;
}

/** RN2: los mensajes ya vienen en orden cronológico; acá se marcan los días y las tandas. */
export function filasDeMensajes(mensajes: MensajeChat[], ahora = new Date()): FilaDeMensaje[] {
  const dias = mensajes.map((mensaje) => etiquetaDelDia(mensaje.enviadoEn, ahora));
  return mensajes.map((mensaje, indice) => {
    const siguiente = mensajes[indice + 1];
    const cambiaElDia = dias[indice + 1] !== dias[indice];
    return {
      mensaje,
      separador: dias[indice] === dias[indice - 1] ? null : dias[indice],
      cierraTanda: siguiente === undefined || cambiaElDia || siguiente.esPropio !== mensaje.esPropio,
    };
  });
}

/** Último mensaje en la lista de conversaciones; los propios se distinguen con "Vos: ". */
export function resumenDelMensaje(mensaje: MensajeChat | null): string {
  if (mensaje === null) return '';
  return mensaje.esPropio ? `Vos: ${mensaje.contenido}` : mensaje.contenido;
}

export function debeMostrarContador(caracteres: number, maximo: number): boolean {
  return caracteres > maximo - CARACTERES_DE_AVISO;
}

export interface FalloDeEnvio {
  mensaje: string;
  sePuedeReintentar: boolean;
}

/** ER1: una falla técnica se puede reintentar. Un rechazo de la API (por ejemplo, RN3) muestra su motivo. */
export function clasificarFalloDeEnvio(error: unknown): FalloDeEnvio {
  // Se revisa por su forma (ErrorApi): así este módulo no depende del cliente HTTP
  const estado = typeof error === 'object' && error !== null && 'estado' in error ? Number(error.estado) : 0;
  const fueRechazado = estado >= 400 && estado < 500 && error instanceof Error;
  if (fueRechazado) return { mensaje: error.message, sePuedeReintentar: false };
  return { mensaje: MENSAJE_FALLO_DE_ENVIO, sePuedeReintentar: true };
}

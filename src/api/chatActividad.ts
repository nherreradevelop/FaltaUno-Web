import { pedir } from './cliente';

export interface MensajeDeActividad {
  id: string;
  actividadId: string;
  esPropio: boolean;
  contenido: string;
  secuencia: number;
  enviadoEn: string;
  emisor?: { id: string | null; nombre: string; fotoUrl: string | null };
}

export interface HistorialDeActividad {
  actividadId: string;
  nombre: string;
  soloLectura: boolean;
  maxCaracteres: number;
  historialVenceEn: string | null;
  historialVencido: boolean;
  mensajes: MensajeDeActividad[];
  antesDe: number | null;
  despuesDe: number | null;
}

/** CU16 FP 3: cursores excluyentes para anteriores o novedades, siempre con la sesión actual. */
export function obtenerChatDeActividad(actividadId: string, pagina: { antesDe?: number; despuesDe?: number } = {}) {
  const consulta = new URLSearchParams();
  if (pagina.antesDe !== undefined) consulta.set('antesDe', String(pagina.antesDe));
  else if (pagina.despuesDe !== undefined) consulta.set('despuesDe', String(pagina.despuesDe));
  const sufijo = consulta.size ? `?${consulta}` : '';
  return pedir<HistorialDeActividad>(`/api/actividades/${actividadId}/chat${sufijo}`);
}

/** CU16 FP 5 / RNF-10: una respuesta perdida se reintenta con el mismo identificador. */
export function enviarMensajeDeActividad(actividadId: string, contenido: string, idEnvioCliente: string) {
  return pedir<MensajeDeActividad>(`/api/actividades/${actividadId}/chat/mensajes`, {
    metodo: 'POST',
    cuerpo: { contenido, idEnvioCliente },
    claveIdempotencia: idEnvioCliente,
  });
}

/** RN3: HTTP y Socket.IO pueden señalar el mismo mensaje; la secuencia define el orden. */
export function unirMensajesDeActividad(anteriores: MensajeDeActividad[], nuevos: MensajeDeActividad[]): MensajeDeActividad[] {
  const unicos = new Map(anteriores.map((mensaje) => [mensaje.id, mensaje]));
  for (const mensaje of nuevos) unicos.set(mensaje.id, { ...unicos.get(mensaje.id), ...mensaje });
  return [...unicos.values()].sort((uno, otro) => uno.secuencia - otro.secuencia);
}

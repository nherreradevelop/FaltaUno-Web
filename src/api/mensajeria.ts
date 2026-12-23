import { pedir } from './cliente';

export interface MensajeChat {
  id: string;
  conversacionId: string;
  esPropio: boolean;
  contenido: string;
  secuencia: number;
  enviadoEn: string;
  venceEn: string;
}
export interface ConversacionChat {
  id: string | null;
  interlocutor: { id: string | null; nombre: string; fotoUrl: string | null };
  soloLectura: boolean;
  sinLeer: boolean;
  ultimoMensaje: MensajeChat | null;
  maxCaracteres: number;
}
export interface PaginaChats {
  conversaciones: ConversacionChat[];
  cursor: string | null;
}
export interface PaginaMensajes {
  conversacion: ConversacionChat;
  mensajes: MensajeChat[];
  antesDe: number | null;
  despuesDe: number | null;
}
const BASE = '/api/conversaciones';

export const listarConversaciones = (cursor?: string | null) =>
  pedir<PaginaChats>(`${BASE}${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`);
export const abrirConversacion = (usuarioId: string) => pedir<ConversacionChat>(`${BASE}/con-usuario/${usuarioId}`);
export const obtenerMensajes = (id: string, pagina: { antesDe?: number; despuesDe?: number } = {}) => {
  const consulta = new URLSearchParams();
  if (pagina.antesDe !== undefined) consulta.set('antesDe', String(pagina.antesDe));
  if (pagina.despuesDe !== undefined) consulta.set('despuesDe', String(pagina.despuesDe));
  return pedir<PaginaMensajes>(`${BASE}/${id}/mensajes?${consulta}`);
};
export const enviarMensaje = (usuarioId: string, contenido: string, idEnvioCliente: string) =>
  pedir<MensajeChat>(`${BASE}/con-usuario/${usuarioId}/mensajes`, {
    metodo: 'POST',
    cuerpo: { contenido, idEnvioCliente },
    claveIdempotencia: idEnvioCliente,
  });
export const leerConversacion = (id: string, hasta: number) =>
  pedir<{ cantidad: number }>(`${BASE}/${id}/lectura`, { metodo: 'PUT', cuerpo: { hasta } });
export const contarChatsSinLeer = () => pedir<{ cantidad: number }>(`${BASE}/no-leidas`);

/** Respuesta HTTP y socket pueden señalar el mismo mensaje. También descarta mensajes vencidos en pantalla. */
export function unirMensajes(anteriores: MensajeChat[], nuevos: MensajeChat[], ahora = Date.now()): MensajeChat[] {
  const unicos = new Map([...anteriores, ...nuevos].filter((m) => new Date(m.venceEn).getTime() > ahora).map((m) => [m.id, m]));
  return [...unicos.values()].sort((a, b) => a.secuencia - b.secuencia);
}

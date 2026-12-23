import { pedir } from './cliente';

/** CU06: el otro usuario de una amistad o de una solicitud. */
export interface UsuarioDeLaLista {
  id: string;
  nombre: string;
  fotoUrl: string | null;
}

export interface Amigo {
  usuario: UsuarioDeLaLista;
  /** ISO 8601: desde cuándo son amigos. */
  amigosDesde: string;
}

export interface Solicitud {
  id: string;
  /** Quien la envió (recibidas) o a quien se le envió (enviadas). */
  usuario: UsuarioDeLaLista;
  /** ISO 8601 */
  fechaSolicitud: string;
}

export interface PaginaDeAmigos {
  amigos: Amigo[];
  pagina: number;
  hayMas: boolean;
}

export interface PaginaDeSolicitudes {
  solicitudes: Solicitud[];
  pagina: number;
  hayMas: boolean;
}

/** CU06 A3 paso 1: amigos, ordenados por nombre, de a 20 (RN7). */
export function obtenerAmigos(pagina: number): Promise<PaginaDeAmigos> {
  return pedir<PaginaDeAmigos>(`/api/amigos?pagina=${pagina}`);
}

/** CU06 A1 y A2 paso 1: solicitudes recibidas pendientes, de a 20 (RN7). */
export function obtenerSolicitudesRecibidas(pagina: number): Promise<PaginaDeSolicitudes> {
  return pedir<PaginaDeSolicitudes>(`/api/amigos/solicitudes/recibidas?pagina=${pagina}`);
}

/** CU06 A4 paso 1: solicitudes enviadas pendientes, de a 20 (RN7). */
export function obtenerSolicitudesEnviadas(pagina: number): Promise<PaginaDeSolicitudes> {
  return pedir<PaginaDeSolicitudes>(`/api/amigos/solicitudes/enviadas?pagina=${pagina}`);
}

/** CU06 RN9: cantidad para el indicador de "Amigos". */
export async function contarSolicitudesRecibidas(): Promise<number> {
  const { cantidad } = await pedir<{ cantidad: number }>('/api/amigos/solicitudes/recibidas/cantidad');
  return cantidad;
}

/** CU06 FP: envía una solicitud de amistad. */
export function enviarSolicitud(destinatarioId: string): Promise<Solicitud> {
  return pedir<Solicitud>('/api/amigos/solicitudes', { metodo: 'POST', cuerpo: { destinatarioId } });
}

/** CU06 A1: acepta una solicitud recibida y devuelve al nuevo amigo. */
export function aceptarSolicitud(solicitudId: string): Promise<Amigo> {
  return pedir<Amigo>(`/api/amigos/solicitudes/${encodeURIComponent(solicitudId)}/aceptar`, { metodo: 'POST' });
}

/** CU06 A2: rechaza una solicitud recibida. */
export function rechazarSolicitud(solicitudId: string): Promise<void> {
  return pedir<void>(`/api/amigos/solicitudes/${encodeURIComponent(solicitudId)}/rechazar`, { metodo: 'POST' });
}

/** CU06 A4: cancela una solicitud enviada. */
export function cancelarSolicitud(solicitudId: string): Promise<void> {
  return pedir<void>(`/api/amigos/solicitudes/${encodeURIComponent(solicitudId)}`, { metodo: 'DELETE' });
}

/** CU06 A3: elimina a un amigo. */
export function eliminarAmigo(usuarioId: string): Promise<void> {
  return pedir<void>(`/api/amigos/${encodeURIComponent(usuarioId)}`, { metodo: 'DELETE' });
}

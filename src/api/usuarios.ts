import { pedir } from './cliente';
import type { Historial, Perfil, PerfilPropio, RelacionDeAmistad, UsuarioSesion } from './tipos';

/** CU30 FP paso 7: un usuario encontrado, solo con información pública (RN2). */
export interface UsuarioEncontrado {
  id: string;
  nombre: string;
  fotoUrl: string | null;
  deportes: { id: number; nombre: string }[];
  valoracionPromedio: number | null;
  relacion: RelacionDeAmistad;
}

export interface PaginaDeUsuariosEncontrados {
  usuarios: UsuarioEncontrado[];
  pagina: number;
  hayMas: boolean;
}

/** Usuario de la sesión actual; se usa al abrir la web para confirmar que la sesión guardada sigue vigente. */
export function obtenerUsuarioActual(): Promise<UsuarioSesion> {
  return pedir<UsuarioSesion>('/api/usuarios/yo');
}

/** CU04 FP. */
export function obtenerMiPerfil(): Promise<PerfilPropio> {
  return pedir<PerfilPropio>('/api/usuarios/yo/perfil');
}

/** CU04 FP paso 2: historial de actividades, de a 10. */
export function obtenerMiHistorial(pagina: number): Promise<Historial> {
  return pedir<Historial>(`/api/usuarios/yo/actividades?pagina=${pagina}`);
}

/** CU04 A1. */
export function obtenerPerfilDeUsuario(usuarioId: string): Promise<Perfil> {
  return pedir<Perfil>(`/api/usuarios/${encodeURIComponent(usuarioId)}/perfil`);
}

/** CU30 FP pasos 4 a 7 y A1: usuarios cuyo nombre contiene el texto, de a 20, ordenados por coincidencia (RN5). */
export function buscarUsuarios(texto: string, deportes: readonly number[], pagina: number): Promise<PaginaDeUsuariosEncontrados> {
  const parametros = new URLSearchParams({ texto, pagina: String(pagina) });
  if (deportes.length > 0) parametros.set('deportes', deportes.join(','));
  return pedir<PaginaDeUsuariosEncontrados>(`/api/usuarios/buscar?${parametros.toString()}`);
}

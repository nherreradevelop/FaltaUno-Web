import type { RelacionDeAmistad } from '../api/tipos';

/**
 * CU30 – Buscar usuarios: reglas y textos que comparten web y mobile (la misma copia está en los dos repos).
 * No depende de la plataforma, así se prueba sin navegador ni dispositivo.
 */

/** CU30 FP paso 5 (acordado con el equipo): el texto a buscar tiene al menos 2 letras. */
export const LARGO_MINIMO_BUSQUEDA = 2;

/** Se busca mientras se escribe, después de esta pausa (la API admite 60 búsquedas por minuto, RNF-11). */
export const ESPERA_DE_BUSQUEDA_MS = 400;

/** Textos al usuario (CU30). Los que la ficha no fija se acordaron al implementar. */
export const MENSAJES_BUSQUEDA = {
  inicio: 'Buscá a otros usuarios por su nombre para ver su perfil, agregarlos como amigos o escribirles.',
  textoCorto: `Escribí al menos ${LARGO_MINIMO_BUSQUEDA} letras para buscar.`, // FP paso 5
  sinResultados: 'No encontramos usuarios con ese nombre.', // E1
  sinResultadosConFiltro: 'No encontramos usuarios con ese nombre que practiquen los deportes elegidos.', // E1 con A1
  errorAlBuscar: 'No pudimos realizar la búsqueda. Probá de nuevo más tarde.', // ER1
  errorAlVerMas: 'No pudimos cargar más resultados. Probá de nuevo.',
} as const;

/** FP paso 5: mensaje de error del campo, o null si el texto se puede buscar. */
export function errorDelTextoDeBusqueda(texto: string): string | null {
  if (texto.trim().length < LARGO_MINIMO_BUSQUEDA) return MENSAJES_BUSQUEDA.textoCorto;
  return null;
}

/** FP paso 7: cómo se indica en cada resultado si ya son amigos o hay una solicitud pendiente; null = sin relación. */
export function etiquetaDeRelacion(relacion: RelacionDeAmistad): string | null {
  if (relacion === 'amigos') return 'Amigos';
  if (relacion === 'solicitudEnviada') return 'Solicitud enviada';
  if (relacion === 'solicitudRecibida') return 'Quiere ser tu amigo';
  return null;
}

/** FP paso 7: los deportes que practica, en una línea ("Surf · Trekking"). */
export function textoDeDeportes(deportes: readonly { nombre: string }[]): string {
  return deportes.map((deporte) => deporte.nombre).join(' · ');
}

/** A1: los deportes elegidos viajan como "1,3" (en la URL y en la consulta a la API). */
export function deportesDesdeTexto(valor: string | null | undefined): number[] {
  const ids = (valor ?? '')
    .split(',')
    .map((parte) => Number(parte.trim()))
    .filter((id) => Number.isInteger(id) && id > 0);
  return [...new Set(ids)].sort((a, b) => a - b);
}

export function deportesATexto(ids: readonly number[]): string {
  return [...ids].sort((a, b) => a - b).join(',');
}

/** A1 paso 1: elegir o sacar un deporte del filtro. */
export function alternarDeporte(elegidos: readonly number[], id: number): number[] {
  const yaEstaba = elegidos.includes(id);
  const nuevos = yaEstaba ? elegidos.filter((otro) => otro !== id) : [...elegidos, id];
  return [...nuevos].sort((a, b) => a - b);
}

/** E1: el aviso de "sin resultados" depende de si hay deportes elegidos. */
export function mensajeSinResultados(hayFiltroDeDeportes: boolean): string {
  if (hayFiltroDeDeportes) return MENSAJES_BUSQUEDA.sinResultadosConFiltro;
  return MENSAJES_BUSQUEDA.sinResultados;
}

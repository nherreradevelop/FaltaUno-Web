/** Solo memoria de la sesión: conserva el identificador de un envío incierto al navegar y reintentar. */
export interface BorradorChat {
  texto: string;
  pendiente: { contenido: string; id: string } | null;
}
const borradores = new Map<string, BorradorChat>();
export const guardarBorrador = (clave: string, borrador: BorradorChat): void => {
  borradores.set(clave, borrador);
};
export const obtenerBorrador = (clave: string): BorradorChat => borradores.get(clave) ?? { texto: '', pendiente: null };
export const limpiarBorradores = (): void => borradores.clear();

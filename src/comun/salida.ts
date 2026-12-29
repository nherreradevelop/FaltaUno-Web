import type { SalidaDeActividad } from '../api/salida';

// Mismo archivo en web/src/comun y mobile/src/comun.

export const MENSAJE_SALIDA = 'Saliste de la actividad.';

/** CU12: el título dice si puede salir, si falta resolver algo o si todavía no puede. */
export function tituloDeSalida(salida: SalidaDeActividad | null, nombreDeActividad: string): string {
  if (salida === null) return 'Salir de la actividad';
  if (salida.puedeSalir) return `¿Salir de ${nombreDeActividad}?`;
  if (salida.gastosPorResolver.length > 0) return 'Antes de salir';
  return 'Todavía no podés salir';
}

/** "las 4 personas que quedan". */
export function textoDeQuienesQuedan(cantidad: number): string {
  if (cantidad === 1) return 'la persona que queda';
  return `las ${cantidad} personas que quedan`;
}

import { pedir, pedirArchivo, TIEMPO_ESPERA_ARCHIVO_MS } from './cliente';
import type { Comprobante } from './gastos';

const ruta = (actividadId: string) => `/api/actividades/${encodeURIComponent(actividadId)}/comprobantes`;

/** CU23 paso 7: se sube al elegirlo; el gasto o pago guarda después su id. */
export const subirComprobante = (actividadId: string, archivo: Blob): Promise<Comprobante> =>
  pedir(ruta(actividadId), { metodo: 'POST', archivo, tiempoDeEsperaMs: TIEMPO_ESPERA_ARCHIVO_MS });

export const descargarComprobante = (actividadId: string, comprobanteId: string): Promise<Blob> =>
  pedirArchivo(`${ruta(actividadId)}/${encodeURIComponent(comprobanteId)}`);

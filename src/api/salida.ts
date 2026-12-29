import { pedir } from './cliente';

export interface SaldoPendiente {
  participacionId: string;
  montoCentesimos: number;
  /** true: el usuario debe; false: le deben. */
  debe: boolean;
}
/** CU12 A2: gasto que figura pagado por quien quiere salir. */
export interface GastoPorResolver {
  id: string;
  concepto: string;
  montoCentesimos: number;
  version: number;
  /** false: es solo de quien sale y sus invitados, así que nadie más puede tomarlo. */
  hayOtrosEnElReparto: boolean;
}
/** CU12 V2 paso 3: qué falta para poder salir y cómo quedan los gastos. */
export interface SalidaDeActividad {
  estado: 'programada' | 'iniciada';
  puedeSalir: boolean;
  gastosPorResolver: GastoPorResolver[];
  saldos: SaldoPendiente[];
  /** Parte por persona antes y después de la salida. */
  recalculo: { concepto: string; antesCentesimos: number; despuesCentesimos: number }[];
  personasQueQuedan: number;
}
export type ResolucionDeGasto =
  { accion: 'devuelto'; participacionId: string; version: number } | { accion: 'eliminar'; version: number };

const ruta = (actividadId: string) => `/api/actividades/${encodeURIComponent(actividadId)}/salida`;

export const consultarSalida = (actividadId: string): Promise<SalidaDeActividad> => pedir(ruta(actividadId));
export const salirDeActividad = (actividadId: string): Promise<unknown> => pedir(ruta(actividadId), { metodo: 'POST' });
export const resolverGastoAlSalir = (
  actividadId: string,
  gastoId: string,
  cuerpo: ResolucionDeGasto,
): Promise<SalidaDeActividad> => pedir(`${ruta(actividadId)}/gastos/${encodeURIComponent(gastoId)}`, { metodo: 'POST', cuerpo });

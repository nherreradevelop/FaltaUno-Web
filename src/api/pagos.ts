import { pedir } from './cliente';
import type { Comprobante } from './gastos';

export interface Pago {
  id: string;
  actividadId: string;
  pagadorId: string;
  receptorId: string;
  registradoPorId: string;
  montoCentesimos: number;
  version: number;
  fechaRegistro: string;
  eliminado: boolean;
  /** Solo en el detalle: el máximo sin contar este pago. */
  maximoCentesimos?: number;
  /** CU26 RN8: una de las dos personas ya salió; no se puede cambiar ni eliminar. */
  cerrado: boolean;
  comprobante: Comprobante | null;
}
export interface DatosPago {
  montoCentesimos: number;
  pagadorId?: string;
  receptorId?: string;
  comprobanteId: string | null;
}
export interface ResultadoPago {
  pago: Pago;
  sinCambios: boolean;
}
export interface IntentoPago {
  clave: string;
  accion: 'registrar' | 'editar' | 'eliminar';
  datos: DatosPago | null;
  pago: Pago | null;
}
export type EstadoOperacionPago = { estado: 'confirmada'; resultado: ResultadoPago } | { estado: 'noRegistrada' };
const base = (id: string) => `/api/actividades/${encodeURIComponent(id)}`;
export const obtenerPago = (id: string, pagoId: string): Promise<Pago> =>
  pedir(`${base(id)}/pagos/${encodeURIComponent(pagoId)}`);
export const consultarOperacionPago = (id: string, clave: string): Promise<EstadoOperacionPago> =>
  pedir(`${base(id)}/operaciones-pagos/${encodeURIComponent(clave)}`);
/** RNF-23: conserva la clave y la versión exactas durante verificación y reenvío. */
export function enviarPago(id: string, intento: IntentoPago): Promise<ResultadoPago> {
  const ruta = `${base(id)}/pagos${intento.pago ? `/${intento.pago.id}` : ''}`;
  let cuerpo: Record<string, unknown>;
  if (intento.accion === 'eliminar') cuerpo = { version: intento.pago!.version };
  else if (intento.pago) {
    const { montoCentesimos, comprobanteId } = intento.datos!;
    cuerpo = { montoCentesimos, comprobanteId, version: intento.pago.version };
  } else cuerpo = { ...intento.datos };
  return pedir(ruta, {
    metodo: { registrar: 'POST', editar: 'PUT', eliminar: 'DELETE' }[intento.accion],
    cuerpo,
    claveIdempotencia: intento.clave,
  });
}

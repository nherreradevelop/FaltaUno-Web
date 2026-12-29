import type { Balance } from '../api/gastos';
import type { Pago } from '../api/pagos';
import { formatearMonto } from './formato';

/** El detalle devuelve el máximo excluyendo el pago anterior, incluso si se invirtió la deuda. */
export function maximoParaPago(pago: Pago | null, balance: Balance | null): number {
  if (pago) return pago.maximoCentesimos ?? 0;
  return balance?.montoCentesimos ?? 0;
}
/** E1: tanto el formulario como el servidor informan el máximo permitido. */
export function validarMontoPago(monto: number | null, maximo: number): string | null {
  if (monto === null || !Number.isSafeInteger(monto) || monto <= 0 || monto > maximo)
    return `Ingresá un monto mayor que cero y de hasta ${formatearMonto(maximo)}.`;
  return null;
}

import { pedir } from './cliente';
import type { Balance, Gasto, PersonaGasto } from './gastos';
import type { Pago } from './pagos';

/** CU34 RN6: alguien entró o salió y los gastos de todos se volvieron a dividir. */
export interface Recalculo {
  id: string;
  participacionId: string;
  motivo: 'union' | 'salida' | 'remocion';
  gastosAfectados: number;
  fecha: string;
}
export type Movimiento =
  { tipo: 'gasto'; gasto: Gasto } | { tipo: 'pago'; pago: Pago } | { tipo: 'recalculo'; recalculo: Recalculo };

export interface OpcionesFinanzas {
  personas: PersonaGasto[];
  /** Para poder nombrar en movimientos viejos a quien ya no participa. */
  personasQueSalieron: PersonaGasto[];
  participacionActualId: string;
  comprobanteObligatorio: boolean;
  puedeEscribir: boolean;
  motivo: string | null;
  puedePagar: boolean;
  motivoPagos: string | null;
  estado: string;
  fechaLimite: string | null;
  historialVencido: boolean;
  historialHasta: string | null;
}
export interface Finanzas {
  movimientos: Movimiento[];
  siguienteCursor: string | null;
  totalGastadoCentesimos: number;
  miParteCentesimos: number;
  balances: Balance[];
  opciones: OpcionesFinanzas;
}

/** CU34: movimientos, saldos y permisos en un solo pedido. */
export function obtenerFinanzas(actividadId: string, cursor?: string): Promise<Finanzas> {
  const pagina = cursor ? `?cursor=${encodeURIComponent(cursor)}` : '';
  return pedir(`/api/actividades/${encodeURIComponent(actividadId)}/movimientos${pagina}`);
}

/** CU11 RN17: lo que pagaría hoy quien se une, con sus invitados. */
export function obtenerParteEstimada(actividadId: string, invitados: number): Promise<{ montoCentesimos: number }> {
  return pedir(`/api/actividades/${encodeURIComponent(actividadId)}/parte-estimada?invitados=${invitados}`);
}

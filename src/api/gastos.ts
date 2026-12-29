import { pedir } from './cliente';

export interface PersonaGasto {
  id: string;
  participacionId: string;
  invitadoId: string | null;
  usuarioId: string | null;
  nombre: string;
  responsable: string;
}
export interface ParteGasto {
  personaId: string;
  participacionId: string;
  montoCentesimos: number;
}
/** Archivo adjunto a un gasto o pago; el contenido se pide aparte (api/comprobantes.ts). */
export interface Comprobante {
  id: string;
  tipo: string;
}
export interface DatosGasto {
  concepto: string;
  montoCentesimos: number;
  pagadorId: string;
  /** CU23 RN8: entre todos los de la actividad; la API lo vuelve a dividir si alguien entra o sale. */
  paraTodos: boolean;
  /** Vacío con paraTodos. */
  participantes: string[];
  comprobanteId: string | null;
}
export interface Gasto {
  id: string;
  actividadId: string;
  registradoPorId: string;
  concepto: string;
  montoCentesimos: number;
  pagadorId: string;
  version: number;
  fechaRegistro: string;
  eliminado: boolean;
  partes: ParteGasto[];
  paraTodos: boolean;
  /** CU24 RN11: involucra a alguien que ya salió; solo cambian el concepto y el comprobante. */
  cerrado: boolean;
  comprobante: Comprobante | null;
}
export interface Balance {
  deudorId: string;
  acreedorId: string;
  montoCentesimos: number;
  /** CU34 RN3: invitados externos del deudor incluidos en la deuda. */
  invitados: string[];
}
export interface ResultadoGasto {
  gasto: Gasto;
  sinCambios: boolean;
}
export interface IntentoGasto {
  clave: string;
  accion: 'registrar' | 'editar' | 'eliminar';
  datos: DatosGasto | null;
  gasto: Gasto | null;
}
export type EstadoOperacion = { estado: 'confirmada'; resultado: ResultadoGasto } | { estado: 'noRegistrada' };
const base = (id: string) => `/api/actividades/${encodeURIComponent(id)}`;

export const obtenerGasto = (id: string, gastoId: string): Promise<Gasto> =>
  pedir(`${base(id)}/gastos/${encodeURIComponent(gastoId)}`);
export const consultarOperacionGasto = (id: string, clave: string): Promise<EstadoOperacion> =>
  pedir(`${base(id)}/operaciones-gastos/${encodeURIComponent(clave)}`);

/** El intento conserva exactamente la misma clave, versión y datos durante la verificación y el reenvío. */
export function enviarGasto(id: string, intento: IntentoGasto): Promise<ResultadoGasto> {
  const ruta = `${base(id)}/gastos${intento.gasto ? `/${intento.gasto.id}` : ''}`;
  const cuerpo =
    intento.accion === 'eliminar'
      ? { version: intento.gasto!.version }
      : { ...intento.datos, ...(intento.gasto ? { version: intento.gasto.version } : {}) };
  return pedir(ruta, {
    metodo: { registrar: 'POST', editar: 'PUT', eliminar: 'DELETE' }[intento.accion],
    cuerpo,
    claveIdempotencia: intento.clave,
  });
}

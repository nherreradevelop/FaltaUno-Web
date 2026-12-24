import type { Deporte } from '../api/tipos';
import { formatearFechaHoraCorta } from '../comun/formato';
import { EtiquetaFaltan } from './CuposDeActividad';
import { IconoDeporte } from './IconoDeporte';

interface PropsCabecera {
  deporte: Deporte;
  /** null: no se muestra cuántos faltan (la actividad ya empezó y no admite incorporaciones). */
  cuposLibres: number | null;
}

/** Primera fila de las tarjetas de actividad, igual en Explorar (CU08) y en Mis actividades (CU14). */
export function CabeceraDeTarjeta({ deporte, cuposLibres }: PropsCabecera) {
  return (
    <div className="tarjeta-actividad__cabecera">
      <span className="tarjeta-actividad__deporte">
        <IconoDeporte clave={deporte.icono} />
        {deporte.nombre}
      </span>
      {cuposLibres !== null && <EtiquetaFaltan cuposLibres={cuposLibres} />}
    </div>
  );
}

/** Cuándo empieza y en qué departamento. */
export function FechaYLugar({ fechaHoraInicio, departamento }: { fechaHoraInicio: string; departamento: string }) {
  return (
    <p className="tarjeta-actividad__lugar texto-suave">
      {formatearFechaHoraCorta(fechaHoraInicio)}
      <span aria-hidden="true"> · </span>
      <IconoUbicacion />
      <span>{departamento}</span>
    </p>
  );
}

function IconoUbicacion() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

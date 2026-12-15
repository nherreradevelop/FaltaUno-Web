import { formatearCuposLibres, textoDeCuantosFaltan } from '../comun/formato';

/** Desde cuántos lugares libres el "Faltan" se pinta fuerte (1 o 2, como en el detalle). */
const LUGARES_PARA_URGENCIA = 2;

interface PropsCupos {
  cupoMaximo: number;
  cuposOcupados: number;
  cuposLibres: number;
}

/** CU08: etiqueta "Faltan N" de las tarjetas (no se muestra si la actividad está completa). */
export function EtiquetaFaltan({ cuposLibres }: Pick<PropsCupos, 'cuposLibres'>) {
  if (cuposLibres <= 0) return null;
  const urgente = cuposLibres <= LUGARES_PARA_URGENCIA;
  return (
    <span className={urgente ? 'tarjeta-actividad__faltan tarjeta-actividad__faltan--urgente' : 'tarjeta-actividad__faltan'}>
      {textoDeCuantosFaltan(cuposLibres)}
    </span>
  );
}

/** CU08: un punto por lugar (lleno = ocupado, punteado = libre) y "X de Y van", igual en Explorar y en Mis actividades. */
export function LugaresDeActividad({ cupoMaximo, cuposOcupados, cuposLibres }: PropsCupos) {
  const ocupados = Math.min(cuposOcupados, cupoMaximo);
  return (
    <div
      className="tarjeta-actividad__lugares"
      role="img"
      aria-label={`${ocupados} de ${cupoMaximo} lugares ocupados. ${formatearCuposLibres(cuposLibres)}`}
    >
      <div className="lugares">
        {Array.from({ length: cupoMaximo }, (_, indice) => (
          <span key={indice} className={indice < ocupados ? 'lugares__punto' : 'lugares__punto lugares__punto--libre'} />
        ))}
      </div>
      <span className="texto-suave">
        {ocupados} de {cupoMaximo} van
      </span>
    </div>
  );
}

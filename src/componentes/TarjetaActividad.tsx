import { Link } from 'react-router';
import type { ActividadEncontrada } from '../api/tipos';
import { formatearFechaHoraCorta, formatearValoracionCorta } from '../comun/formato';
import { ETIQUETA_NIVEL } from '../paginas/mensajesExplorar';
import { Avatar } from './Avatar';
import { EtiquetaFaltan, LugaresDeActividad } from './CuposDeActividad';
import { IconoDeporte } from './IconoDeporte';

/**
 * CU08: una actividad de la búsqueda (mockup 3, con mis recomendaciones).
 * Toda la tarjeta lleva al detalle (CU09) por el título; «Ver actividad» también.
 */
export function TarjetaActividad({ actividad }: { actividad: ActividadEncontrada }) {
  const rutaDetalle = `/actividades/${encodeURIComponent(actividad.id)}`;

  return (
    <article className="tarjeta tarjeta-actividad">
      <div className="tarjeta-actividad__cabecera">
        <span className="tarjeta-actividad__deporte">
          <IconoDeporte clave={actividad.deporte.icono} />
          {actividad.deporte.nombre}
        </span>
        <EtiquetaFaltan cuposLibres={actividad.cuposLibres} />
      </div>

      <h3 className="tarjeta-actividad__nombre">
        <Link to={rutaDetalle} className="tarjeta-actividad__enlace">
          {actividad.nombre}
        </Link>
      </h3>

      <p className="tarjeta-actividad__lugar texto-suave">
        {formatearFechaHoraCorta(actividad.fechaHoraInicio)}
        <span aria-hidden="true"> · </span>
        <IconoUbicacion />
        <span>{actividad.departamento}</span>
      </p>

      <ul className="tarjeta-actividad__etiquetas" aria-label="Nivel y traslado">
        <li className="etiqueta etiqueta--neutra">{ETIQUETA_NIVEL[actividad.nivel]}</li>
        {actividad.esOrganizador && <li className="etiqueta etiqueta--organizador">Organizada por vos</li>}
        {actividad.requiereVehiculo && <li className="etiqueta">Buscando traslado</li>}
        {actividad.tieneVehiculo && (
          <li className="etiqueta" title="El organizador indicó que tiene vehículo; no garantiza asientos disponibles.">
            Con locomoción
          </li>
        )}
      </ul>

      <LugaresDeActividad
        cupoMaximo={actividad.cupoMaximo}
        cuposOcupados={actividad.cuposOcupados}
        cuposLibres={actividad.cuposLibres}
      />

      <div className="tarjeta-actividad__pie">
        {actividad.organizador && (
          <div className="tarjeta-actividad__organizador">
            <Avatar nombre={actividad.organizador.nombre} fotoUrl={null} tamano={32} />
            <span className="tarjeta-actividad__nombre-organizador">{actividad.organizador.nombre}</span>
            {actividad.organizador.valoracionPromedio !== null && (
              <span className="tarjeta-actividad__valoracion">
                ★ {formatearValoracionCorta(actividad.organizador.valoracionPromedio)}
              </span>
            )}
          </div>
        )}
        <Link to={rutaDetalle} className="tarjeta-actividad__sumarme">
          Ver actividad
        </Link>
      </div>
    </article>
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

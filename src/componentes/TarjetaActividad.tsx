import { Link } from 'react-router';
import type { ActividadEncontrada } from '../api/tipos';
import { formatearValoracionCorta } from '../comun/formato';
import { ETIQUETA_NIVEL } from '../paginas/mensajesExplorar';
import { Avatar } from './Avatar';
import { LugaresDeActividad } from './CuposDeActividad';
import { CabeceraDeTarjeta, FechaYLugar } from './DatosDeActividad';

/**
 * CU08: una actividad de la búsqueda (mockup 3, con mis recomendaciones).
 * Toda la tarjeta lleva al detalle (CU09) por el título; «Ver actividad» también.
 */
export function TarjetaActividad({ actividad }: { actividad: ActividadEncontrada }) {
  const rutaDetalle = `/actividades/${encodeURIComponent(actividad.id)}`;

  return (
    <article className="tarjeta tarjeta-actividad">
      <CabeceraDeTarjeta deporte={actividad.deporte} cuposLibres={actividad.cuposLibres} />

      <h3 className="tarjeta-actividad__nombre">
        <Link to={rutaDetalle} className="tarjeta-actividad__enlace">
          {actividad.nombre}
        </Link>
      </h3>

      <FechaYLugar fechaHoraInicio={actividad.fechaHoraInicio} departamento={actividad.departamento} />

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

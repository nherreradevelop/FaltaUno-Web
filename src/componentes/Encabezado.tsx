import { useNotificaciones } from '../notificaciones/ProveedorNotificaciones';
import { LogoFaltaUno } from './LogoFaltaUno';
import { Link, NavLink } from 'react-router';
import { useSesion } from '../sesion/SesionContexto';
import { Avatar } from './Avatar';
import { CampanaNotificaciones } from './CampanaNotificaciones';

/**
 * Encabezado de las pantallas con sesión (mockup W02). "Explorar" lleva a la búsqueda (CU08), "Crear actividad" al alta (CU10)
 * y el avatar a "Mi perfil" (CU04 FP paso 1). La campana abre las notificaciones (CU40).
 * CU07: el indicador cuenta conversaciones con mensajes sin leer. Pendiente: CU06 Amigos.
 */
export function Encabezado() {
  const { sesion } = useSesion();
  const { chatsSinLeer } = useNotificaciones();
  if (!sesion) {
    return null;
  }

  return (
    <header className="encabezado">
      <div className="encabezado__izquierda">
        <Link to="/" className="encabezado__marca">
          <LogoFaltaUno />
        </Link>
        <nav className="encabezado__navegacion" aria-label="Principal">
          <NavLink to="/" end className="encabezado__enlace">
            Explorar actividades
          </NavLink>
          <NavLink to="/mis-actividades" className="encabezado__enlace">
            Mis actividades
          </NavLink>
          <NavLink
            to="/mensajes"
            className="encabezado__enlace encabezado__enlace--mensajes"
            aria-label={`Mensajes, ${chatsSinLeer} conversaciones sin leer`}
            title={chatsSinLeer > 0 ? `${chatsSinLeer} chats con mensajes sin leer` : 'Mensajes'}
          >
            Mensajes
            {chatsSinLeer > 0 && (
              <span className="encabezado__indicador-mensajes" aria-hidden="true">
                {chatsSinLeer > 9 ? '9+' : chatsSinLeer}
              </span>
            )}
          </NavLink>
        </nav>
      </div>
      <div className="encabezado__derecha">
        {/* CU10 – Crear actividad */}
        <Link to="/actividades/crear" className="boton enlace-boton encabezado__crear">
          + Crear actividad
        </Link>
        {/* CU40 – Notificaciones */}
        <CampanaNotificaciones />
        <Link to="/perfil" className="encabezado__perfil" aria-label="Mi perfil" title="Mi perfil">
          <Avatar nombre={sesion.usuario.nombre} fotoUrl={sesion.usuario.fotoUrl} tamano={40} />
        </Link>
      </div>
    </header>
  );
}

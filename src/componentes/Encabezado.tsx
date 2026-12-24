import { useNotificaciones } from '../notificaciones/ProveedorNotificaciones';
import { LogoFaltaUno } from './LogoFaltaUno';
import { Link, NavLink } from 'react-router';
import { useSesion } from '../sesion/SesionContexto';
import { Avatar } from './Avatar';
import { CampanaNotificaciones } from './CampanaNotificaciones';
import { useSolicitudesRecibidas } from '../amigos/ProveedorAmigos';
import { textoDelIndicador } from '../notificaciones/notificaciones';
import { RUTA_AMIGOS } from '../paginas/mensajesAmigos';

/**
 * Encabezado de las pantallas con sesión (mockup W02). "Explorar" lleva a la búsqueda (CU08), "Crear actividad" al alta (CU10)
 * y el avatar a "Mi perfil" (CU04 FP paso 1). La campana abre las notificaciones (CU40).
 * CU07: el indicador cuenta conversaciones con mensajes sin leer. "Amigos" lleva al CU06 y muestra
 * cuántas solicitudes recibidas hay pendientes (CU06 RN9).
 */
export function Encabezado() {
  const { sesion } = useSesion();
  const { chatsSinLeer } = useNotificaciones();
  const recibidasPendientes = useSolicitudesRecibidas();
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
          <NavLink to="/" end className="encabezado__enlace" aria-label="Explorar actividades">
            Explorar<span className="encabezado__solo-ancho"> actividades</span>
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
          <NavLink to={RUTA_AMIGOS} className="encabezado__enlace" aria-label={etiquetaDeAmigos(recibidasPendientes)}>
            Amigos
            <IndicadorDeAmigos cantidad={recibidasPendientes} />
          </NavLink>
        </nav>
      </div>
      <div className="encabezado__derecha">
        {/* CU10 – Crear actividad */}
        <Link to="/actividades/crear" className="boton enlace-boton encabezado__crear" aria-label="Crear actividad">
          + Crear<span className="encabezado__solo-ancho"> actividad</span>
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

/** CU06 RN9: el número no es la única señal; la etiqueta accesible dice cuántas solicitudes hay. */
function etiquetaDeAmigos(cantidad: number): string {
  if (cantidad <= 0) return 'Amigos';
  return cantidad === 1 ? 'Amigos, 1 solicitud de amistad' : `Amigos, ${cantidad} solicitudes de amistad`;
}

function IndicadorDeAmigos({ cantidad }: { cantidad: number }) {
  const texto = textoDelIndicador(cantidad);
  if (texto === null) return null;
  return (
    <span className="encabezado__indicador" aria-hidden="true">
      {texto}
    </span>
  );
}

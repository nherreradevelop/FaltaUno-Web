import { Outlet, useMatch } from 'react-router';
import { Encabezado } from '../componentes/Encabezado';
import { ProveedorAmigos } from '../amigos/ProveedorAmigos';
import { ProveedorNotificaciones } from '../notificaciones/ProveedorNotificaciones';

/**
 * Estructura común de las pantallas con sesión: encabezado y, debajo, la pantalla de la ruta.
 * Las notificaciones (CU40) viven mientras haya sesión: al cerrarla se desmontan y cierran la conexión en tiempo real.
 * El indicador de solicitudes de amistad (CU06 RN9) vive igual, dentro de las notificaciones, que tienen el socket.
 */
export function DisenoPrivado() {
  const conversacion = useMatch('/mensajes/:id');
  const conversacionNueva = useMatch('/mensajes/usuario/:usuarioId');
  const esChat = Boolean(conversacion || conversacionNueva);
  return (
    <ProveedorNotificaciones>
      <ProveedorAmigos>
        <div className={esChat ? 'diseno-privado--chat' : undefined}>
          <Encabezado />
          <Outlet />
        </div>
      </ProveedorAmigos>
    </ProveedorNotificaciones>
  );
}

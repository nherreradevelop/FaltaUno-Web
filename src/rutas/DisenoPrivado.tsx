import { Outlet, useMatch } from 'react-router';
import { Encabezado } from '../componentes/Encabezado';
import { ProveedorNotificaciones } from '../notificaciones/ProveedorNotificaciones';

/**
 * Estructura común de las pantallas con sesión: encabezado y, debajo, la pantalla de la ruta.
 * Las notificaciones (CU40) viven mientras haya sesión: al cerrarla se desmontan y cierran la conexión en tiempo real.
 */
export function DisenoPrivado() {
  const conversacion = useMatch('/mensajes/:id');
  const conversacionNueva = useMatch('/mensajes/usuario/:usuarioId');
  const esChat = Boolean(conversacion || conversacionNueva);
  return (
    <ProveedorNotificaciones>
      <div className={esChat ? 'diseno-privado--chat' : undefined}>
        <Encabezado />
        <Outlet />
      </div>
    </ProveedorNotificaciones>
  );
}

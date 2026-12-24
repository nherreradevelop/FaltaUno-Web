import { Link } from 'react-router';
import { IconoMensaje } from './Iconos';

/** CU07 (disparador): globito que abre la conversación con otro usuario, desde su perfil, la lista de amigos o una actividad. */
export function BotonDeMensaje({ usuarioId, nombre }: { usuarioId: string; nombre: string }) {
  return (
    <Link
      to={`/mensajes/usuario/${usuarioId}`}
      className="boton-redondo boton-redondo--suave"
      aria-label={`Enviar mensaje a ${nombre}`}
      title="Enviar mensaje"
    >
      <IconoMensaje />
    </Link>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link, useMatch } from 'react-router';
import { obtenerMensajes, type ConversacionChat } from '../api/mensajeria';
import { AvatarDeConversacion } from '../componentes/AvatarDeConversacion';
import { IconoCerrar } from '../componentes/Iconos';
import { suscribirConversacionesActualizadas } from '../comun/actualizacionesMensajeria';
import { useSesion } from '../sesion/SesionContexto';
import { mensajeParaAvisar } from './criterioDeAviso';

const DURACION_MS = 6000;

/**
 * CU07 FP paso 7: mientras se usa otra pantalla, muestra abajo el mensaje que acaba de llegar; al tocarlo se abre
 * la conversación. En Mensajes no aparece, porque ahí ya se ve.
 */
export function AvisoDeMensaje() {
  const { sesion } = useSesion();
  const usuarioId = sesion?.usuario.id;
  const estaEnMensajes = useMatch('/mensajes/*') !== null;
  const [conversacion, setConversacion] = useState<ConversacionChat | null>(null);

  useEffect(() => {
    if (usuarioId === undefined || estaEnMensajes) return;
    let vigente = true;
    const yaAvisados = new Set<string>();

    const desuscribir = suscribirConversacionesActualizadas(usuarioId, async (conversacionId) => {
      const { conversacion: actualizada } = await obtenerMensajes(conversacionId);
      const mensaje = mensajeParaAvisar(actualizada, yaAvisados);
      if (!vigente || mensaje === null) return;
      yaAvisados.add(mensaje.id);
      setConversacion(actualizada);
    });
    return () => {
      vigente = false;
      desuscribir();
      setConversacion(null);
    };
  }, [usuarioId, estaEnMensajes]);

  return (
    // El contenedor siempre está: así el lector de pantalla anuncia lo que aparece adentro
    <div className="aviso-mensaje" role="status">
      {conversacion?.ultimoMensaje && (
        <TarjetaDeAviso
          key={conversacion.ultimoMensaje.id}
          conversacion={conversacion}
          contenido={conversacion.ultimoMensaje.contenido}
          alCerrar={() => setConversacion(null)}
        />
      )}
    </div>
  );
}

interface PropsTarjeta {
  conversacion: ConversacionChat;
  contenido: string;
  alCerrar: () => void;
}

function TarjetaDeAviso({ conversacion, contenido, alCerrar }: PropsTarjeta) {
  const { interlocutor } = conversacion;
  const [enPausa, setEnPausa] = useState(false);
  const cerrar = useRef(alCerrar);
  cerrar.current = alCerrar;

  // Se cierra solo, salvo que lo estén mirando (mouse o foco encima) o que la pestaña no esté a la vista
  useEffect(() => {
    if (enPausa) return;
    const temporizador = setInterval(() => {
      if (document.visibilityState === 'visible') cerrar.current();
    }, DURACION_MS);
    return () => clearInterval(temporizador);
  }, [enPausa]);

  return (
    <div
      className="aviso-mensaje__tarjeta"
      onMouseEnter={() => setEnPausa(true)}
      onMouseLeave={() => setEnPausa(false)}
      onFocus={() => setEnPausa(true)}
      onBlur={() => setEnPausa(false)}
    >
      <Link to={`/mensajes/${conversacion.id}`} className="aviso-mensaje__enlace">
        <AvatarDeConversacion interlocutor={interlocutor} tamano={44} />
        <span className="aviso-mensaje__datos">
          <strong>{interlocutor.nombre}</strong>
          <span className="aviso-mensaje__contenido">{contenido}</span>
        </span>
      </Link>
      <button type="button" className="boton-redondo" onClick={alCerrar} aria-label="Cerrar el aviso">
        <IconoCerrar />
      </button>
    </div>
  );
}

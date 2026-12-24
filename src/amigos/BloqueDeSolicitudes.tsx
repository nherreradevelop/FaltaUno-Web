import { Link } from 'react-router';
import { aceptarSolicitud, cancelarSolicitud, rechazarSolicitud } from '../api/amigos';
import { Avatar } from '../componentes/Avatar';
import { IconoCerrar } from '../componentes/Iconos';
import { haceCuanto } from '../notificaciones/notificaciones';
import { MENSAJES_AMIGOS, PESTANAS_DE_SOLICITUDES, type PestanaDeSolicitudes } from '../paginas/mensajesAmigos';
import { ErrorDeLista, EsqueletoDeLista } from './EstadosDeLista';
import type { ElementoDeAmigos, ListaDeAmigos } from './useListaDeAmigos';

interface PropsPestanas {
  activa: PestanaDeSolicitudes;
  recibidasPendientes: number;
  alElegir: (pestana: PestanaDeSolicitudes) => void;
}

/** Recibidas y Enviadas. RN9: Recibidas muestra cuántas hay pendientes. */
export function PestanasDeSolicitudes({ activa, recibidasPendientes, alElegir }: PropsPestanas) {
  return (
    <div className="selector-doble" role="tablist" aria-label="Solicitudes de amistad">
      {PESTANAS_DE_SOLICITUDES.map(({ pestana, etiqueta }) => {
        const pendientes = pestana === 'recibidas' ? recibidasPendientes : 0;
        return (
          <button
            key={pestana}
            type="button"
            role="tab"
            aria-selected={pestana === activa}
            aria-label={pendientes > 0 ? `${etiqueta}, ${pendientes} pendientes` : etiqueta}
            className="selector-doble__opcion"
            onClick={() => alElegir(pestana)}
          >
            {etiqueta}
            {pendientes > 0 && (
              <span className="encabezado__indicador" aria-hidden="true">
                {pendientes}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface PropsLista {
  pestana: PestanaDeSolicitudes;
  lista: ListaDeAmigos;
  /** Cuántas se muestran como máximo; sin límite, todas las cargadas. */
  limite?: number;
  enColumnas?: boolean;
}

/** A1, A2 y A4: los renglones de solicitudes, los mismos en el bloque y en la ventana. */
export function ListaDeSolicitudes({ pestana, lista, limite, enColumnas = false }: PropsLista) {
  const { estado } = lista;
  if (estado.tipo === 'cargando') return <EsqueletoDeLista />;
  if (estado.tipo === 'error') return <ErrorDeLista alReintentar={lista.reintentar} />;
  if (estado.elementos.length === 0) return <p className="amigos__vacio texto-suave">{MENSAJES_AMIGOS.vacio[pestana]}</p>;

  return (
    <ul className={enColumnas ? 'amigos__lista amigos__lista--columnas' : 'amigos__lista'}>
      {estado.elementos.slice(0, limite).map((elemento) => (
        <li key={elemento.clave} className="amigos__renglon">
          <Link to={`/usuarios/${elemento.usuario.id}`} className="amigos__usuario">
            <Avatar nombre={elemento.usuario.nombre} fotoUrl={elemento.usuario.fotoUrl} tamano={44} />
            <span className="amigos__datos">
              <span className="amigos__nombre">{elemento.usuario.nombre}</span>
              <span className="amigos__detalle">{textoDeFecha(pestana, elemento)}</span>
            </span>
          </Link>
          {pestana === 'recibidas' ? (
            <AccionesDeRecibida elemento={elemento} lista={lista} />
          ) : (
            <AccionDeEnviada elemento={elemento} lista={lista} />
          )}
        </li>
      ))}
    </ul>
  );
}

function textoDeFecha(pestana: PestanaDeSolicitudes, elemento: ElementoDeAmigos): string {
  const cuando = haceCuanto(elemento.fecha);
  return pestana === 'enviadas' ? `Enviada ${cuando.toLowerCase()}` : cuando;
}

function AccionesDeRecibida({ elemento, lista }: { elemento: ElementoDeAmigos; lista: ListaDeAmigos }) {
  const { nombre } = elemento.usuario;
  const solicitudId = elemento.solicitudId ?? '';
  const deshabilitado = lista.ocupado !== null;
  return (
    <div className="amigos__acciones">
      <button
        type="button"
        className="boton-redondo boton-redondo--con-borde"
        onClick={() => lista.operar(elemento, () => rechazarSolicitud(solicitudId), MENSAJES_AMIGOS.solicitudRechazada(nombre))}
        disabled={deshabilitado}
        aria-label={`Rechazar la solicitud de ${nombre}`}
        title="Rechazar"
      >
        <IconoCerrar />
      </button>
      <button
        type="button"
        className="boton-primario"
        onClick={() => lista.operar(elemento, () => aceptarSolicitud(solicitudId), MENSAJES_AMIGOS.solicitudAceptada(nombre))}
        disabled={deshabilitado}
        aria-busy={lista.ocupado === elemento.clave}
        aria-label={`Aceptar la solicitud de ${nombre}`}
      >
        Aceptar
      </button>
    </div>
  );
}

function AccionDeEnviada({ elemento, lista }: { elemento: ElementoDeAmigos; lista: ListaDeAmigos }) {
  const { nombre } = elemento.usuario;
  const solicitudId = elemento.solicitudId ?? '';
  return (
    <div className="amigos__acciones">
      <button
        type="button"
        className="boton-secundario"
        onClick={() => lista.operar(elemento, () => cancelarSolicitud(solicitudId), MENSAJES_AMIGOS.solicitudCancelada(nombre))}
        disabled={lista.ocupado !== null}
        aria-busy={lista.ocupado === elemento.clave}
        aria-label={`Cancelar la solicitud a ${nombre}`}
      >
        Cancelar
      </button>
    </div>
  );
}

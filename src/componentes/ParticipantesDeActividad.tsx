import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { obtenerParticipantes } from '../api/actividades';
import type { ParticipanteDeActividad } from '../api/tipos';
import { filasDeParticipantes, MENSAJE_FALLA_PARTICIPANTES } from '../paginas/mensajesActividad';
import { useSesion } from '../sesion/SesionContexto';
import type { MiValoracion } from '../api/valoraciones';
import { MENSAJES_VALORACION } from '../comun/valoraciones';
import type { ResultadoDeRemocionCerrada } from '../comun/remocionDeParticipante';
import { Avatar } from './Avatar';
import { DialogoDeRemocion } from './DialogoDeRemocion';
import { IconoRemover } from './Iconos';
import { EstrellasDeValoracion } from './EstrellasDeValoracion';
import { FormularioDeValoracion } from './FormularioDeValoracion';
import { ResumenDeValoraciones, type EstadoMisValoraciones } from './ValoracionesDeActividad';

export interface EstadoParticipantes {
  participantes: ParticipanteDeActividad[];
  hayMas: boolean;
  cargando: boolean;
  hayFalla: boolean;
  verMas: () => void;
  reintentar: () => void;
}

/**
 * CU09 A1: participantes de la actividad, de a 20; "Ver más" agrega la página siguiente.
 * Se pide una sola vez por pantalla, desde el detalle, y la pestaña Participantes muestra el resultado.
 */
export function useParticipantes(actividadId: string, habilitado: boolean): EstadoParticipantes {
  const [participantes, setParticipantes] = useState<ParticipanteDeActividad[]>([]);
  const [paginaCargada, setPaginaCargada] = useState(0);
  const [paginaPedida, setPaginaPedida] = useState(1);
  /** Se incrementa al tocar "Reintentar" para volver a pedir la misma página. */
  const [intento, setIntento] = useState(0);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [hayFalla, setHayFalla] = useState(false);

  useEffect(() => {
    if (!habilitado) {
      return;
    }
    // Si el usuario sale de la pantalla antes de que llegue la respuesta, se descarta
    let vigente = true;
    setCargando(true);
    setHayFalla(false);

    obtenerParticipantes(actividadId, paginaPedida)
      .then((pagina) => {
        if (!vigente) return;
        // La página 1 reemplaza la lista: si el efecto corre de nuevo (recarga en desarrollo) no se duplican filas
        setParticipantes((anteriores) => (pagina.pagina === 1 ? pagina.participantes : [...anteriores, ...pagina.participantes]));
        setPaginaCargada(pagina.pagina);
        setHayMas(pagina.hayMas);
      })
      .catch(() => {
        if (vigente) setHayFalla(true); // CU09 ER1
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
    };
  }, [actividadId, habilitado, paginaPedida, intento]);

  return {
    participantes,
    hayMas,
    cargando,
    hayFalla,
    verMas: () => setPaginaPedida(paginaCargada + 1),
    // RNF-10: vuelve a pedir la página que falló; las ya cargadas no se piden de nuevo ni se duplican
    reintentar: () => setIntento((anterior) => anterior + 1),
  };
}

interface PropsParticipantes {
  actividadId: string;
  lista: EstadoParticipantes;
  /** A1 paso 3 y RN2: lo decide la API en las opciones del detalle (removerParticipantes). */
  puedeRemover: boolean;
  /** CU31 paso 9, E1 y E2: el detalle muestra el aviso y se recarga con la lista y los cupos actualizados. */
  alTerminarRemocion: (resultado: ResultadoDeRemocionCerrada) => void;
  /**
   * CU21: valoraciones del usuario, o null si la API no ofrece valorar (la actividad no está Iniciada ni Archivada,
   * o el usuario no forma parte, CU09 RN5).
   */
  valoraciones: EstadoMisValoraciones | null;
}

interface ParticipanteAValorar {
  id: string;
  nombre: string;
}

/** CU31 paso 3: a quién se está por remover, con sus invitados externos (RN4). */
interface ParticipanteARemover {
  id: string;
  nombre: string;
  invitadosExternos: string[];
}

/** CU09 A1: lista de participantes (usuarios registrados e invitados externos), en la pestaña "Participantes". */
export function ParticipantesDeActividad({
  actividadId,
  lista,
  puedeRemover,
  alTerminarRemocion,
  valoraciones,
}: PropsParticipantes) {
  const { sesion } = useSesion();
  const usuarioActualId = sesion?.usuario.id ?? null;
  const { participantes, hayMas, cargando, hayFalla } = lista;
  // CU21 FP paso 3: el participante que se está valorando (el formulario está abierto)
  const [valorando, setValorando] = useState<ParticipanteAValorar | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // CU31 paso 3: la confirmación abierta para este participante
  const [removiendo, setRemoviendo] = useState<ParticipanteARemover | null>(null);

  function alGuardarValoracion(valoracion: MiValoracion) {
    if (valorando === null || valoraciones === null) return;
    valoraciones.registrar(valorando.id, valoracion);
    setValorando(null);
    setAviso(MENSAJES_VALORACION.guardada); // FP paso 10
  }

  function abrirValoracion(participante: ParticipanteAValorar) {
    setAviso(null);
    setValorando(participante);
  }

  return (
    <div className="participantes">
      {valoraciones && <ResumenDeValoraciones valoraciones={valoraciones} aviso={aviso} />}

      {participantes.length > 0 && (
        <ul className="participantes__lista">
          {filasDeParticipantes(participantes).map((fila) => (
            <li key={fila.clave} className="participantes__item">
              {fila.tipo === 'usuario' ? (
                <FilaDeParticipante
                  participante={fila.participante}
                  puedeRemover={puedeRemover}
                  valoraciones={valoraciones}
                  usuarioActualId={usuarioActualId}
                  alValorar={abrirValoracion}
                  alRemover={setRemoviendo}
                />
              ) : (
                <FilaDeInvitado nombre={fila.nombre} invitadoPor={fila.invitadoPor} />
              )}
            </li>
          ))}
        </ul>
      )}

      {cargando && <p className="texto-suave">Cargando participantes…</p>}

      {hayFalla && (
        <div className="aviso-error actividad__error" role="alert">
          <span>{MENSAJE_FALLA_PARTICIPANTES}</span>
          <button type="button" className="boton-secundario" onClick={lista.reintentar}>
            Reintentar
          </button>
        </div>
      )}

      {hayMas && !cargando && !hayFalla && (
        <button type="button" className="boton-secundario" onClick={lista.verMas}>
          Ver más
        </button>
      )}

      {valorando && valoraciones && (
        <FormularioDeValoracion
          key={valorando.id}
          actividadId={actividadId}
          participante={valorando}
          valoracionActual={valoraciones.porUsuario.get(valorando.id) ?? null}
          alGuardar={alGuardarValoracion}
          alCerrar={() => setValorando(null)}
        />
      )}

      {removiendo && (
        <DialogoDeRemocion
          key={removiendo.id}
          actividadId={actividadId}
          participante={removiendo}
          alCancelar={() => setRemoviendo(null)} // A1: sigue en la actividad
          alTerminar={(resultado) => {
            setRemoviendo(null);
            alTerminarRemocion(resultado);
          }}
        />
      )}
    </div>
  );
}

interface PropsFila {
  participante: ParticipanteDeActividad;
  puedeRemover: boolean;
  valoraciones: EstadoMisValoraciones | null;
  usuarioActualId: string | null;
  alValorar: (participante: ParticipanteAValorar) => void;
  alRemover: (participante: ParticipanteARemover) => void;
}

function FilaDeParticipante({ participante, puedeRemover, valoraciones, usuarioActualId, alValorar, alRemover }: PropsFila) {
  const { usuario } = participante;
  const esElUsuarioActual = usuario !== null && usuario.id === usuarioActualId;
  // CU21 RN1 y RN5: se valora a los demás participantes registrados, no a uno mismo ni a una cuenta cerrada.
  // Las estrellas aparecen cuando llegaron las valoraciones, así muestran si ya lo valoraste y con cuánto.
  const puedeValorarlo =
    valoraciones !== null && usuario !== null && !esElUsuarioActual && valoraciones.porUsuario.has(usuario.id);
  return (
    <div className="participantes__persona">
      {usuario ? (
        <Link to={`/usuarios/${usuario.id}`} className="participantes__usuario">
          <Avatar nombre={usuario.nombre} fotoUrl={usuario.fotoUrl} tamano={40} />
          <span className="participantes__texto">
            <span className="participantes__nombre">
              {usuario.nombre}
              {esElUsuarioActual && <span className="participantes__vos"> (vos)</span>}
            </span>
            {participante.esOrganizador && <span className="participantes__rol">Organizador</span>}
            {/* CU11 paso 5: solo llega si quien mira forma parte de la actividad */}
            {participante.puntoPartida && (
              <span className="participantes__punto-partida" title={participante.puntoPartida.direccion}>
                Sale desde {participante.puntoPartida.direccion}
              </span>
            )}
          </span>
        </Link>
      ) : (
        <span className="participantes__usuario texto-suave">Usuario eliminado</span>
      )}
      {puedeValorarlo && (
        <EstrellasDeValoracion
          nombre={usuario.nombre}
          valoracion={valoraciones.porUsuario.get(usuario.id) ?? null}
          alPresionar={() => alValorar({ id: usuario.id, nombre: usuario.nombre })}
        />
      )}
      {usuario && !esElUsuarioActual && (
        <Link to={`/mensajes/usuario/${usuario.id}`} className="boton-secundario">
          Enviar mensaje
        </Link>
      )}
      {/* CU09 A1 paso 3 y CU31 paso 2. E3: nunca sobre el organizador. Una cuenta cerrada no se puede remover (decisión del equipo) */}
      {puedeRemover && !participante.esOrganizador && usuario !== null && (
        <button
          type="button"
          className="participantes__remover"
          aria-label={`Remover a ${usuario.nombre}`}
          title="Remover de la actividad"
          onClick={() => alRemover({ id: usuario.id, nombre: usuario.nombre, invitadosExternos: participante.invitadosExternos })}
        >
          <IconoRemover />
        </button>
      )}
    </div>
  );
}

/** CU09 A1: un invitado externo, con quién lo trae. No tiene perfil ni se valora (no es un usuario registrado). */
function FilaDeInvitado({ nombre, invitadoPor }: { nombre: string; invitadoPor: string | null }) {
  return (
    <div className="participantes__persona">
      <span className="participantes__usuario">
        <span className="avatar participantes__avatar-invitado" aria-hidden="true">
          +
        </span>
        <span className="participantes__texto">
          <span className="participantes__nombre">{nombre}</span>
          <span className="participantes__rol participantes__rol--invitado">
            {invitadoPor ? `Invitado por ${invitadoPor}` : 'Invitado externo'}
          </span>
        </span>
      </span>
    </div>
  );
}

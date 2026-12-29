import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChatDeActividad } from '../componentes/ChatDeActividad';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { obtenerDetalleDeActividad } from '../api/actividades';
import type { DetalleActividad, NivelActividad } from '../api/tipos';
import {
  formatearCuantoFalta,
  formatearDia,
  formatearFechaHora,
  formatearHora,
  formatearMonto,
  textoDeCuantosFaltan,
} from '../comun/formato';
import { textoDeSaldo } from '../comun/finanzas';
import { MENSAJE_SALIDA } from '../comun/salida';
import { PanelDeGastos } from '../finanzas/PanelDeGastos';
import { SalirDeActividad } from '../finanzas/SalirDeActividad';
import { useFinanzas, type ModeloFinanzas } from '../hooks/useFinanzas';
import { Avatar } from '../componentes/Avatar';
import { BotonDeSilencio, useSilencioDeActividad, type SilencioDeActividad } from '../componentes/BotonDeSilencio';
import { FormularioUnirse, type ResultadoAlUnirse } from '../componentes/FormularioUnirse';
import { LimiteDeError } from '../componentes/LimiteDeError';
import {
  IconoBilletera,
  IconoCalendario,
  IconoCompartir,
  IconoInformacion,
  IconoMasOpciones,
  IconoMensaje,
  IconoTilde,
} from '../componentes/Iconos';
import { IconoDeporte } from '../componentes/IconoDeporte';
import { MapaDelRecorrido } from '../componentes/MapaDelRecorrido';
import { TarjetaDePronostico } from '../componentes/TarjetaDePronostico';
import { puntosDePartidaEnMapa } from '../comun/puntosDePartida';
import type { ResultadoDeRemocionCerrada } from '../comun/remocionDeParticipante';
import { ParticipantesDeActividad, useParticipantes } from '../componentes/ParticipantesDeActividad';
import { useMisValoraciones } from '../componentes/ValoracionesDeActividad';
import {
  ACCIONES_DEL_MENU,
  ACCIONES_RAPIDAS,
  accionesOfrecidas,
  accionPrincipal,
  clasificarErrorDeActividad,
  ETIQUETA_NIVEL,
  ETIQUETA_ROL,
  pestanasDisponibles,
  type ErrorDeActividad,
  type OpcionPendiente,
  type PestanaDeActividad,
} from './mensajesActividad';
import { ETIQUETA_ESTADO } from './mensajesPerfil';

/** Estado de navegación con el que CU10 abre esta pantalla al terminar el alta. */
export interface EstadoDeActividadCreada {
  actividadCreada: { destinoProvisional: boolean };
}

type EstadoPantalla = { tipo: 'cargando' } | { tipo: 'listo'; actividad: DetalleActividad } | ErrorDeActividad;

/** CU11 FP paso 10, E1, E2 y E3: resultado de intentar unirse, que se muestra arriba del detalle. */
type AvisoDeIncorporacion = { tipo: 'exito' | 'error'; mensaje: string } | null;

/**
 * W – CU09 Detalle de actividad (/actividades/:id).
 * Sin sesión, RutaPrivada lleva al login y después vuelve acá (A3).
 */
export function DetalleActividadPage() {
  const { id = '' } = useParams();
  // key: al pasar de una actividad a otra, la pantalla arranca de cero
  return (
    <LimiteDeError
      key={id}
      alternativa={(reintentar) => (
        <main className="actividad">
          <BotonVolver />
          <div className="aviso-error actividad__error" role="alert">
            <span>No fue posible cargar el detalle de la actividad. Probá de nuevo más tarde.</span>
            <button type="button" className="boton-secundario" onClick={reintentar}>
              Reintentar
            </button>
          </div>
        </main>
      )}
    >
      <PantallaDetalle actividadId={id} />
    </LimiteDeError>
  );
}

function PantallaDetalle({ actividadId }: { actividadId: string }) {
  const [estado, setEstado] = useState<EstadoPantalla>({ tipo: 'cargando' });
  /** Se incrementa al tocar "Reintentar" (CU09 ER1, RNF-10). */
  const [intento, setIntento] = useState(0);
  const [aviso, setAviso] = useState<AvisoDeIncorporacion>(null);
  /** Cambia al recargar después de unirse: vuelve a montar el detalle para que pida de nuevo los participantes. */
  const [version, setVersion] = useState(0);
  // CU20: silenciar o reactivar las notificaciones, a partir de lo que trajo el detalle (FP paso 2)
  const silencio = useSilencioDeActividad(actividadId, estado.tipo === 'listo' ? estado.actividad.silenciada : null);

  useEffect(() => {
    // Si el usuario sale de la pantalla antes de que llegue la respuesta, se descarta
    let vigente = true;
    setEstado({ tipo: 'cargando' });

    obtenerDetalleDeActividad(actividadId)
      .then((actividad) => {
        if (vigente) setEstado({ tipo: 'listo', actividad });
      })
      .catch((error: unknown) => {
        if (vigente) setEstado(clasificarErrorDeActividad(error));
      });

    return () => {
      vigente = false;
    };
  }, [actividadId, intento]);

  /**
   * CU11 FP paso 10 (y E1/E2/E3): avisa el resultado y recarga el detalle sin mostrar el esqueleto,
   * así se ve "Ya estás anotado" y los cupos actualizados (FP paso 8).
   */
  const recargarConAviso = useCallback(
    (nuevoAviso: AvisoDeIncorporacion) => {
      setAviso(nuevoAviso);
      obtenerDetalleDeActividad(actividadId)
        .then((actividad) => {
          setEstado({ tipo: 'listo', actividad });
          setVersion((anterior) => anterior + 1);
        })
        .catch((error: unknown) => setEstado(clasificarErrorDeActividad(error)));
    },
    [actividadId],
  );

  const alTerminarIncorporacion = useCallback(
    (resultado: ResultadoAlUnirse) =>
      recargarConAviso({ tipo: resultado.tipo === 'unido' ? 'exito' : 'error', mensaje: resultado.mensaje }),
    [recargarConAviso],
  );

  /** CU31 paso 9, E1 y E2: avisa el resultado y recarga, así se ven la lista y los cupos actualizados. */
  const alTerminarRemocion = useCallback(
    (resultado: ResultadoDeRemocionCerrada) => {
      if (resultado.tipo === 'sesionVencida') return; // el cliente HTTP ya cerró la sesión y el router lleva al login
      recargarConAviso({ tipo: resultado.tipo === 'removido' ? 'exito' : 'error', mensaje: resultado.mensaje });
    },
    [recargarConAviso],
  );

  /** CU12 paso 11: ya no participa; el detalle se recarga y se puede volver a unir si hay lugar. */
  const alSalir = useCallback(() => recargarConAviso({ tipo: 'exito', mensaje: MENSAJE_SALIDA }), [recargarConAviso]);

  // CU09 E2: se informa que la actividad no está disponible y se vuelve al inicio
  if (estado.tipo === 'noDisponible') {
    return <Navigate to="/" replace state={{ aviso: estado.mensaje }} />;
  }

  return (
    <main className="actividad">
      <BotonVolver />
      <AvisoDeActividadCreada />
      {aviso && (
        <p className={aviso.tipo === 'exito' ? 'aviso-info' : 'aviso-error'} role={aviso.tipo === 'exito' ? 'status' : 'alert'}>
          {aviso.mensaje}
        </p>
      )}
      {silencio.aviso && (
        <p
          className={silencio.aviso.tipo === 'exito' ? 'aviso-info' : 'aviso-error'}
          role={silencio.aviso.tipo === 'exito' ? 'status' : 'alert'}
        >
          {silencio.aviso.mensaje}
        </p>
      )}
      {estado.tipo === 'cargando' && <EsqueletoDeCarga />}

      {estado.tipo === 'falla' && (
        <div className="aviso-error actividad__error" role="alert">
          <span>{estado.mensaje}</span>
          <button type="button" className="boton-secundario" onClick={() => setIntento((anterior) => anterior + 1)}>
            Reintentar
          </button>
        </div>
      )}

      {estado.tipo === 'listo' && (
        <DetalleDeLaActividad
          key={version}
          actividad={estado.actividad}
          silencio={silencio}
          alTerminarIncorporacion={alTerminarIncorporacion}
          alTerminarRemocion={alTerminarRemocion}
          alSalir={alSalir}
        />
      )}
    </main>
  );
}

/** CU10 FP paso 11: confirma el alta cuando se llega desde la creación de la actividad. */
function AvisoDeActividadCreada() {
  const location = useLocation();
  const actividadCreada = (location.state as EstadoDeActividadCreada | null)?.actividadCreada;
  if (!actividadCreada) return null;
  return (
    <>
      <p className="aviso-info" role="status">
        ¡Actividad creada! Ya estás registrado como organizador y participante.
      </p>
      {actividadCreada.destinoProvisional && (
        <p className="aviso-error" role="status">
          Usamos una ubicación por defecto como destino. Como organizador, tenés que editarla más adelante.
        </p>
      )}
    </>
  );
}

/** Vuelve a la pantalla anterior (búsqueda, historial…); si se entró directo por un enlace, al inicio. */
function BotonVolver() {
  const navegar = useNavigate();
  // React Router guarda en history.state.idx cuántas pantallas propias hay detrás de esta
  const hayPantallaAnterior = ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0;
  return (
    <button type="button" className="actividad__volver" onClick={() => (hayPantallaAnterior ? navegar(-1) : navegar('/'))}>
      ‹ Volver
    </button>
  );
}

/** Mientras carga se muestra la forma de la pantalla, para que no salte el contenido al llegar (CU09 FP paso 2). */
function EsqueletoDeCarga() {
  return (
    <div className="esqueleto" role="status" aria-label="Cargando actividad">
      <div className="esqueleto__bloque esqueleto__bloque--etiquetas" />
      <div className="esqueleto__bloque esqueleto__bloque--titulo" />
      <div className="esqueleto__fila">
        <div className="esqueleto__bloque esqueleto__bloque--tarjeta" />
        <div className="esqueleto__bloque esqueleto__bloque--tarjeta" />
        <div className="esqueleto__bloque esqueleto__bloque--tarjeta" />
      </div>
      <div className="esqueleto__bloque esqueleto__bloque--grande" />
    </div>
  );
}

interface PropsDetalle {
  actividad: DetalleActividad;
  silencio: SilencioDeActividad;
  alTerminarIncorporacion: (resultado: ResultadoAlUnirse) => void;
  alTerminarRemocion: (resultado: ResultadoDeRemocionCerrada) => void;
  alSalir: () => void;
}

/** Arriba qué es la actividad y qué se puede hacer; abajo, las secciones a lo ancho: Detalle, Chat y Gastos. */
function DetalleDeLaActividad({ actividad, silencio, alTerminarIncorporacion, alTerminarRemocion, alSalir }: PropsDetalle) {
  // Una sola consulta para el saldo de la pestaña, la sección Gastos y la salida
  const finanzas = useFinanzas(actividad.id, actividad.opciones.includes('verGastos'));
  const [pestanaActiva, setPestanaActiva] = useState<PestanaDeActividad>('detalle');
  /** CU11 FP paso 3: el formulario para unirse se abre desde la acción principal. */
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [saliendo, setSaliendo] = useState(false);

  function abrirSalida() {
    setSaliendo(true);
  }

  return (
    <>
      <header className="actividad__encabezado">
        <Cabecera actividad={actividad} />
        <Acciones actividad={actividad} silencio={silencio} alUnirse={() => setFormularioAbierto(true)} />
      </header>
      <AvisoDeEstado actividad={actividad} />
      <Pestanas actividad={actividad} finanzas={finanzas} pestanaActiva={pestanaActiva} alElegirPestana={setPestanaActiva} />
      <div
        role="tabpanel"
        id={`panel-${pestanaActiva}`}
        aria-labelledby={pestanasDisponibles(actividad.opciones).length > 1 ? `pestana-${pestanaActiva}` : undefined}
      >
        {/* Se oculta en vez de desmontarse: al volver de Gastos no se piden de nuevo los participantes ni el mapa */}
        <div hidden={pestanaActiva !== 'detalle'}>
          <SeccionDetalle actividad={actividad} alTerminarRemocion={alTerminarRemocion} alPedirSalir={abrirSalida} />
        </div>
        {pestanaActiva === 'chat' && <ChatDeActividad key={actividad.id} actividadId={actividad.id} />}
        {pestanaActiva === 'gastos' && <PanelDeGastos actividadId={actividad.id} modelo={finanzas} />}
      </div>

      {actividad.opciones.includes('unirse') && (
        <FormularioUnirse
          actividad={actividad}
          abierto={formularioAbierto}
          alCancelar={() => setFormularioAbierto(false)} // CU11 A1: sigue fuera de la actividad
          alTerminar={(resultado) => {
            setFormularioAbierto(false);
            alTerminarIncorporacion(resultado);
          }}
        />
      )}
      {saliendo && finanzas.finanzas && (
        <SalirDeActividad
          actividadId={actividad.id}
          nombreDeActividad={actividad.nombre}
          opciones={finanzas.finanzas.opciones}
          alSalir={() => {
            setSaliendo(false);
            alSalir();
          }}
          alIrAGastos={() => {
            setSaliendo(false);
            setPestanaActiva('gastos');
          }}
          alCerrar={() => setSaliendo(false)}
        />
      )}
    </>
  );
}

interface PropsSeccionDetalle {
  actividad: DetalleActividad;
  alTerminarRemocion: (resultado: ResultadoDeRemocionCerrada) => void;
  alPedirSalir: () => void;
}

/** A la izquierda lo que se lee para decidir (cuándo, dónde, pronóstico); a la derecha, quiénes van. */
function SeccionDetalle({ actividad, alTerminarRemocion, alPedirSalir }: PropsSeccionDetalle) {
  const participantes = useParticipantes(actividad.id, actividad.opciones.includes('verParticipantes'));
  // CU21: solo si la API ofrece valorar (actividad Iniciada o Archivada y el usuario forma parte, RN5)
  const puedeValorar = actividad.opciones.includes('valorar');
  const valoraciones = useMisValoraciones(actividad.id, puedeValorar);
  // Memo: el mapa vuelve a marcar los puntos solo cuando cambia la lista, no en cada render
  const puntosDePartida = useMemo(() => puntosDePartidaEnMapa(participantes.participantes), [participantes.participantes]);

  return (
    <div className="actividad__columnas">
      <div className="actividad__principal">
        {actividad.descripcion && (
          <section className="tarjeta" aria-label="Descripción">
            <p className="actividad__descripcion">{actividad.descripcion}</p>
          </section>
        )}
        {/* CU09 A2: cuándo, salida, destino y mapa juntos */}
        {actividad.opciones.includes('verMapa') ? (
          <MapaDelRecorrido origen={actividad.origen} destino={actividad.destino} puntosDePartida={puntosDePartida}>
            <Cuando actividad={actividad} />
          </MapaDelRecorrido>
        ) : (
          <section className="tarjeta" aria-label="Cuándo">
            <Cuando actividad={actividad} />
          </section>
        )}
        <Pronostico actividad={actividad} />
      </div>

      <aside className="actividad__lateral">
        <section className="tarjeta actividad__van" aria-labelledby="titulo-van">
          <LugaresDeLaActividad actividad={actividad} />
          {/* CU09 A1: con la opción de remover si es el organizador (CU31) y las valoraciones (CU21) */}
          {actividad.opciones.includes('verParticipantes') && (
            <ParticipantesDeActividad
              actividadId={actividad.id}
              lista={participantes}
              puedeRemover={actividad.opciones.includes('removerParticipantes')}
              alTerminarRemocion={alTerminarRemocion}
              valoraciones={puedeValorar ? valoraciones : null}
            />
          )}
        </section>
        {/* CU12: abre la confirmación o lo que falta resolver */}
        {actividad.opciones.includes('abandonar') && (
          <button type="button" className="actividad__salir" onClick={alPedirSalir}>
            Salir de la actividad
          </button>
        )}
      </aside>
    </div>
  );
}

function Cabecera({ actividad }: { actividad: DetalleActividad }) {
  const etiquetaRol = ETIQUETA_ROL[actividad.miRol];
  return (
    <section className="actividad__cabecera">
      <ul className="actividad__etiquetas" aria-label="Estado, deporte y nivel">
        {/* CU09 RN4: estado de la actividad */}
        <li className={`etiqueta etiqueta--${actividad.estado}`}>{ETIQUETA_ESTADO[actividad.estado]}</li>
        <li className="etiqueta etiqueta--neutra boton-con-icono">
          <IconoDeporte clave={actividad.deporte.icono} tamano={16} />
          {actividad.deporte.nombre}
        </li>
        <li className="etiqueta etiqueta--neutra">{ETIQUETA_NIVEL[actividad.nivel]}</li>
        {/* CU09 FP paso 3: relación del usuario con la actividad */}
        {etiquetaRol && (
          <li className="etiqueta etiqueta--rol">
            <IconoTilde />
            {etiquetaRol}
          </li>
        )}
      </ul>
      <h1>{actividad.nombre}</h1>
      {/* Si el organizador es el propio usuario, ya lo dice la etiqueta "Sos el organizador" */}
      {actividad.miRol !== 'organizador' && <Organizador organizador={actividad.organizador} />}
    </section>
  );
}

/**
 * Cuántos van y cuántos lugares quedan: un punto lleno por lugar ocupado y uno punteado por lugar libre.
 * Glosario: solo una actividad Programada admite incorporaciones; después importa cuántos fueron, no cuántos faltan.
 */
function LugaresDeLaActividad({ actividad }: { actividad: DetalleActividad }) {
  const { cuposOcupados, cupoMaximo } = actividad;
  const ocupados = Math.min(cuposOcupados, cupoMaximo);
  const libres = cupoMaximo - ocupados;
  const mostrarCuantosFaltan = actividad.estado === 'programada' && libres > 0;
  return (
    <>
      <div className="actividad__lugares-cabecera">
        <h2 id="titulo-van">
          Van {cuposOcupados} de {cupoMaximo}
        </h2>
        {mostrarCuantosFaltan && <span className="etiqueta actividad__faltan">{textoDeCuantosFaltan(libres)}</span>}
      </div>
      <div
        className="lugares"
        role="progressbar"
        aria-label="Lugares ocupados"
        aria-valuemin={0}
        aria-valuemax={cupoMaximo}
        aria-valuenow={cuposOcupados}
      >
        {Array.from({ length: cupoMaximo }, (_, indice) => (
          <span key={indice} className={indice < ocupados ? 'lugares__punto' : 'lugares__punto lugares__punto--libre'} />
        ))}
      </div>
    </>
  );
}

/** Fecha, cuánto falta y cuánto sale el traslado. */
function Cuando({ actividad }: { actividad: DetalleActividad }) {
  return (
    <div className="actividad__renglon">
      <IconoCalendario />
      <div>
        <p>
          <strong>
            {formatearDia(actividad.fechaHoraInicio)} · {formatearHora(actividad.fechaHoraInicio)}
          </strong>
        </p>
        <p className="texto-suave">{formatearCuantoFalta(actividad.fechaHoraInicio)}</p>
        {actividad.costoEstimadoCentesimos !== null && (
          <p className="texto-suave">Traslado estimado: {formatearMonto(actividad.costoEstimadoCentesimos)}</p>
        )}
      </div>
    </div>
  );
}

function Organizador({ organizador }: { organizador: DetalleActividad['organizador'] }) {
  if (organizador === null) {
    return <p className="texto-suave">Organiza: usuario eliminado</p>;
  }
  return (
    <Link to={`/usuarios/${organizador.id}`} className="actividad__organizador">
      <Avatar nombre={organizador.nombre} fotoUrl={organizador.fotoUrl} tamano={32} />
      <span>Organiza {organizador.nombre}</span>
    </Link>
  );
}

/** CU09 E1 (cancelada), RN4 (iniciada: fecha límite de gastos) y RN5 (archivada: solo lectura). */
function AvisoDeEstado({ actividad }: { actividad: DetalleActividad }) {
  if (actividad.estado === 'cancelada') {
    return (
      <p className="aviso-error" role="status">
        Esta actividad fue cancelada.
      </p>
    );
  }
  if (actividad.estado === 'iniciada' && actividad.fechaLimiteGastos) {
    return (
      <p className="aviso-info" role="status">
        La actividad ya comenzó. Se pueden registrar gastos y pagos hasta el {formatearFechaHora(actividad.fechaLimiteGastos)}.
      </p>
    );
  }
  if (actividad.estado === 'archivada') {
    return (
      <p className="aviso-info" role="status">
        Esta actividad está archivada: se puede consultar en modo solo lectura.
      </p>
    );
  }
  return null;
}

/** CU15: el workflow C de n8n pide el pronóstico de las actividades programadas que empiezan dentro de una semana. */
const DIAS_ANTES_DEL_PRONOSTICO = 7;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

/** CU15: la actividad está programada y todavía no entró en el plazo en que n8n pide su pronóstico. */
function faltaParaElPronostico(actividad: DetalleActividad, ahora: Date = new Date()): boolean {
  const milisegundosHastaElInicio = new Date(actividad.fechaHoraInicio).getTime() - ahora.getTime();
  return actividad.estado === 'programada' && milisegundosHastaElInicio > DIAS_ANTES_DEL_PRONOSTICO * MS_POR_DIA;
}

/**
 * CU09 FP paso 2 y CU15: información ambiental disponible. Si la actividad empieza en más de una semana, avisa cuándo
 * va a aparecer; si no, sin información no se muestra nada (aparece cuando n8n termina de generarlo). Con tarjeta
 * muestra semáforo, datos y consejo; los informes viejos siguen como texto.
 */
function Pronostico({ actividad }: { actividad: DetalleActividad }) {
  const { pronostico } = actividad;
  if (pronostico === null) {
    if (!faltaParaElPronostico(actividad)) return null;
    return (
      <section className="tarjeta actividad__pronostico" aria-labelledby="titulo-pronostico">
        <h2 id="titulo-pronostico">Pronóstico</h2>
        <p>
          Todavía no hay pronóstico para este día. Aparecerá <strong>una semana antes</strong> de la fecha de inicio.
        </p>
      </section>
    );
  }
  if (pronostico.tarjeta) {
    return (
      <section className="tarjeta actividad__pronostico" aria-labelledby="titulo-pronostico">
        <TarjetaDePronostico
          tarjeta={pronostico.tarjeta}
          horaActividad={formatearHora(actividad.fechaHoraInicio)}
          aptoPara={textoAptoPara(pronostico.nivelRecomendado)}
        />
        <p className="texto-suave actividad__pie-pronostico">Actualizado {formatearFechaHora(pronostico.fechaGeneracion)}</p>
      </section>
    );
  }
  // Informes viejos: solo texto
  return (
    <section className="tarjeta actividad__pronostico" aria-labelledby="titulo-pronostico">
      <h2 id="titulo-pronostico">Pronóstico</h2>
      {pronostico.nivelRecomendado && (
        <p className="actividad__nivel-recomendado">{textoAptoPara(pronostico.nivelRecomendado)}.</p>
      )}
      <p>{pronostico.resumen}</p>
      <p className="texto-suave actividad__pie-pronostico">Actualizado {formatearFechaHora(pronostico.fechaGeneracion)}</p>
    </section>
  );
}

/** "Apto para nivel intermedio", o null si el informe no recomienda un nivel. */
function textoAptoPara(nivel: NivelActividad | null): string | null {
  if (nivel === null) return null;
  return `Apto para nivel ${ETIQUETA_NIVEL[nivel].toLowerCase()}`;
}

/**
 * CU09 FP paso 4 y RN2: la acción principal grande, las de un toque como botones con ícono y el resto en
 * "Más opciones". Solo las que la API habilitó; unirse (CU11) y silenciar (CU20) ya funcionan, el resto queda
 * deshabilitado hasta que exista su caso de uso.
 */
interface PropsAcciones {
  actividad: DetalleActividad;
  silencio: SilencioDeActividad;
  alUnirse: () => void;
}

function Acciones({ actividad, silencio, alUnirse }: PropsAcciones) {
  const principal = accionPrincipal(actividad.opciones);
  const rapidas = accionesOfrecidas(ACCIONES_RAPIDAS, actividad.opciones);
  const delMenu = accionesOfrecidas(ACCIONES_DEL_MENU, actividad.opciones);
  const rapidasPendientes = rapidas.filter((accion) => accion.opcion !== 'silenciar');
  const cantidadPendientes = rapidasPendientes.length + delMenu.length;
  if (principal === null && rapidas.length === 0 && delMenu.length === 0) {
    return null;
  }

  return (
    <section className="actividad__acciones" aria-label="Acciones">
      {principal && (
        <button type="button" className="boton actividad__accion-principal" onClick={alUnirse}>
          {principal.etiqueta}
        </button>
      )}
      <div className="actividad__acciones-secundarias">
        {rapidas.map((accion) =>
          accion.opcion === 'silenciar' ? (
            <BotonDeSilencio key={accion.opcion} silencio={silencio} />
          ) : (
            // Pendiente: CU19 (compartir)
            <button
              key={accion.opcion}
              type="button"
              className="boton-secundario boton-con-icono"
              disabled
              title={TEXTO_PROXIMAMENTE}
            >
              <IconoCompartir />
              {accion.etiqueta}
            </button>
          ),
        )}
        {delMenu.length > 0 && <MenuDeOpciones acciones={delMenu} />}
      </div>
      {/* Que un botón apagado no parezca roto: se avisa a la vista, no solo al pasar el mouse */}
      {cantidadPendientes > 0 && (
        <p className="actividad__proximamente">
          {cantidadPendientes === 1
            ? 'Esta opción va a estar disponible próximamente.'
            : 'Estas opciones van a estar disponibles próximamente.'}
        </p>
      )}
    </section>
  );
}

/** "Más opciones" (⋯): acciones menos frecuentes; las que sacan al usuario o terminan la actividad, al final y en rojo. */
function MenuDeOpciones({ acciones }: { acciones: OpcionPendiente[] }) {
  return (
    <details className="menu-opciones">
      <summary className="boton-secundario boton-icono" aria-label="Más opciones" title="Más opciones">
        <IconoMasOpciones />
      </summary>
      <div className="menu-opciones__lista" role="menu">
        {acciones.map((accion) => (
          <button
            key={accion.opcion}
            type="button"
            role="menuitem"
            className={accion.esPeligrosa ? 'menu-opciones__item menu-opciones__item--peligro' : 'menu-opciones__item'}
            disabled
            title={TEXTO_PROXIMAMENTE}
          >
            {accion.etiqueta}
          </button>
        ))}
      </div>
    </details>
  );
}

/** Opciones de casos de uso pendientes: al usuario no se le muestra el código interno. */
const TEXTO_PROXIMAMENTE = 'Disponible próximamente';

const ICONOS_DE_PESTANA = {
  detalle: IconoInformacion,
  chat: IconoMensaje,
  gastos: IconoBilletera,
} satisfies Record<PestanaDeActividad, () => ReactNode>;

interface PropsPestanas {
  actividad: DetalleActividad;
  finanzas: ModeloFinanzas;
  pestanaActiva: PestanaDeActividad;
  alElegirPestana: (pestana: PestanaDeActividad) => void;
}

/** Detalle, Chat y Gastos. A quien no participa solo le corresponde el detalle: no se muestran pestañas. */
function Pestanas({ actividad, finanzas, pestanaActiva, alElegirPestana }: PropsPestanas) {
  const pestanas = pestanasDisponibles(actividad.opciones);
  if (pestanas.length === 1) return null;
  const saldo = finanzas.finanzas && textoDeSaldo(finanzas.finanzas);
  return (
    <div className="pestanas" role="tablist" aria-label="Secciones de la actividad">
      {pestanas.map(({ pestana, etiqueta }) => {
        const Icono = ICONOS_DE_PESTANA[pestana];
        return (
          <button
            key={pestana}
            type="button"
            role="tab"
            id={`pestana-${pestana}`}
            aria-selected={pestana === pestanaActiva}
            aria-controls={`panel-${pestana}`}
            className="pestanas__pestana"
            onClick={() => alElegirPestana(pestana)}
          >
            <Icono />
            {etiqueta}
            {pestana === 'gastos' && saldo && <span className="pestanas__dato">{saldo.texto}</span>}
          </button>
        );
      })}
    </div>
  );
}

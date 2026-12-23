import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  aceptarSolicitud,
  cancelarSolicitud,
  eliminarAmigo,
  obtenerAmigos,
  obtenerSolicitudesEnviadas,
  obtenerSolicitudesRecibidas,
  rechazarSolicitud,
  type UsuarioDeLaLista,
} from '../api/amigos';
import { useSolicitudesRecibidas } from '../amigos/ProveedorAmigos';
import { refrescarAmigos, suscribirActualizacionDeAmigos } from '../comun/actualizacionesAmigos';
import { Avatar } from '../componentes/Avatar';
import { DialogoDeConfirmacion } from '../componentes/DialogoDeConfirmacion';
import {
  agregarPagina,
  clasificarErrorDeAmistad,
  etiquetaConPendientes,
  MENSAJES_AMIGOS,
  PESTANAS_DE_SOLICITUDES,
  pestanaDesdeLaUrl,
  quitarDeLaLista,
  SECCIONES_DE_AMIGOS,
  seccionDePestana,
  TEXTO_CONFIRMAR_ELIMINAR,
  type PestanaDeAmigos,
  type PestanaDeSolicitudes,
  type SeccionDeAmigos,
} from './mensajesAmigos';

/** CU30: pantalla de búsqueda de usuarios. */
const RUTA_BUSCAR_USUARIOS = '/usuarios/buscar';

/** Un renglón de cualquiera de las tres listas: el otro usuario y, en las solicitudes, su id. */
interface Elemento {
  clave: string;
  usuario: UsuarioDeLaLista;
  solicitudId: string | null;
}

type EstadoLista =
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | { tipo: 'listo'; elementos: Elemento[]; pagina: number; hayMas: boolean; cargandoMas: boolean };

type Aviso = { tipo: 'exito' | 'error'; mensaje: string } | null;

/** Pide una página de la pestaña y la convierte en renglones. */
async function pedirPagina(pestana: PestanaDeAmigos, pagina: number) {
  if (pestana === 'amigos') {
    const respuesta = await obtenerAmigos(pagina);
    const elementos = respuesta.amigos.map((amigo) => ({ clave: amigo.usuario.id, usuario: amigo.usuario, solicitudId: null }));
    return { elementos, hayMas: respuesta.hayMas };
  }
  const respuesta =
    pestana === 'recibidas' ? await obtenerSolicitudesRecibidas(pagina) : await obtenerSolicitudesEnviadas(pagina);
  const elementos = respuesta.solicitudes.map((solicitud) => ({
    clave: solicitud.id,
    usuario: solicitud.usuario,
    solicitudId: solicitud.id,
  }));
  return { elementos, hayMas: respuesta.hayMas };
}

/**
 * W – CU06 Gestionar lista de amigos: dos secciones, Amigos (A3) y Solicitudes, con las pestañas Recibidas (A1 y A2)
 * y Enviadas (A4). Lo que se muestra va en la URL para que la notificación de solicitud recibida abra "Recibidas" (CU40 V3).
 * Arriba está "Buscar usuarios" (CU30), el camino para encontrar a quién agregar.
 */
export function AmigosPage() {
  const [parametros, setParametros] = useSearchParams();
  const pestanaActiva = pestanaDesdeLaUrl(parametros.get('pestana'));
  const seccionActiva = seccionDePestana(pestanaActiva);
  const recibidasPendientes = useSolicitudesRecibidas();
  const [aviso, setAviso] = useState<Aviso>(null);
  /** Al volver a Solicitudes se abre la última pestaña que se miró ahí. */
  const [ultimaDeSolicitudes, setUltimaDeSolicitudes] = useState<PestanaDeSolicitudes>('recibidas');

  function mostrar(pestana: PestanaDeAmigos) {
    setAviso(null);
    setParametros(pestana === 'amigos' ? {} : { pestana });
  }

  function elegirSeccion(seccion: SeccionDeAmigos) {
    if (seccion === seccionActiva) return;
    if (pestanaActiva !== 'amigos') setUltimaDeSolicitudes(pestanaActiva);
    mostrar(seccion === 'amigos' ? 'amigos' : ultimaDeSolicitudes);
  }

  return (
    <main className="amigos">
      <div className="amigos__encabezado">
        <h1>Amigos</h1>
        {/* CU30 FP paso 1 */}
        <Link to={RUTA_BUSCAR_USUARIOS} className="boton-secundario enlace-boton">
          Buscar usuarios
        </Link>
      </div>

      {aviso && (
        <p className={aviso.tipo === 'exito' ? 'aviso-info' : 'aviso-error'} role={aviso.tipo === 'exito' ? 'status' : 'alert'}>
          {aviso.mensaje}
        </p>
      )}

      <section className="tarjeta amigos__contenido">
        <div className="pestanas" role="tablist" aria-label="Amigos y solicitudes">
          {SECCIONES_DE_AMIGOS.map(({ seccion, etiqueta }) => (
            <button
              key={seccion}
              type="button"
              role="tab"
              id={`seccion-${seccion}`}
              aria-selected={seccion === seccionActiva}
              aria-controls={`panel-${seccion}`}
              className="pestanas__pestana"
              onClick={() => elegirSeccion(seccion)}
            >
              {etiquetaConPendientes(seccion, etiqueta, recibidasPendientes)}
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`panel-${seccionActiva}`} aria-labelledby={`seccion-${seccionActiva}`}>
          {seccionActiva === 'solicitudes' && (
            <div className="pestanas-secundarias" role="tablist" aria-label="Solicitudes recibidas y enviadas">
              {PESTANAS_DE_SOLICITUDES.map(({ pestana, etiqueta }) => (
                <button
                  key={pestana}
                  type="button"
                  role="tab"
                  aria-selected={pestana === pestanaActiva}
                  className="pestanas-secundarias__pestana"
                  onClick={() => mostrar(pestana)}
                >
                  {etiquetaConPendientes(pestana, etiqueta, recibidasPendientes)}
                </button>
              ))}
            </div>
          )}
          {/* key: al cambiar de pestaña la lista arranca de cero */}
          <ListaDeLaPestana key={pestanaActiva} pestana={pestanaActiva} alAvisar={setAviso} />
        </div>
      </section>
    </main>
  );
}

function ListaDeLaPestana({ pestana, alAvisar }: { pestana: PestanaDeAmigos; alAvisar: (aviso: Aviso) => void }) {
  const [estado, setEstado] = useState<EstadoLista>({ tipo: 'cargando' });
  /** Renglón con una operación en curso: sus botones quedan deshabilitados (RNF-10). */
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aEliminar, setAEliminar] = useState<Elemento | null>(null);

  const cargarPrimeraPagina = useCallback(() => {
    let vigente = true;
    pedirPagina(pestana, 1)
      .then(({ elementos, hayMas }) => {
        if (vigente) setEstado({ tipo: 'listo', elementos, pagina: 1, hayMas, cargandoMas: false });
      })
      .catch(() => {
        // Si ya había una lista, se conserva: el error de un refresco en segundo plano no la borra
        if (vigente) setEstado((anterior) => (anterior.tipo === 'listo' ? anterior : { tipo: 'error' }));
      });
    return () => {
      vigente = false;
    };
  }, [pestana]);

  useEffect(() => cargarPrimeraPagina(), [cargarPrimeraPagina]);

  // A1 paso 7: cuando otro usuario acepta, envía, cancela o elimina, la lista se actualiza sola
  useEffect(() => suscribirActualizacionDeAmigos(cargarPrimeraPagina), [cargarPrimeraPagina]);

  function reintentar() {
    setEstado({ tipo: 'cargando' });
    cargarPrimeraPagina();
  }

  async function verMas() {
    if (estado.tipo !== 'listo') return;
    setEstado({ ...estado, cargandoMas: true });
    try {
      const siguiente = await pedirPagina(pestana, estado.pagina + 1);
      setEstado((anterior) =>
        anterior.tipo === 'listo'
          ? {
              tipo: 'listo',
              elementos: agregarPagina(anterior.elementos, siguiente.elementos, (elemento) => elemento.clave),
              pagina: anterior.pagina + 1,
              hayMas: siguiente.hayMas,
              cargandoMas: false,
            }
          : anterior,
      );
    } catch {
      setEstado((anterior) => (anterior.tipo === 'listo' ? { ...anterior, cargandoMas: false } : anterior));
      alAvisar({ tipo: 'error', mensaje: MENSAJES_AMIGOS.errorAlCargar });
    }
  }

  /** Ejecuta una operación sobre un renglón y, si sale bien, lo saca de la lista sin volver a pedirla. */
  async function operar(elemento: Elemento, operacion: () => Promise<unknown>, mensajeDeExito: string) {
    setOcupado(elemento.clave);
    alAvisar(null);
    try {
      await operacion();
      setEstado((anterior) =>
        anterior.tipo === 'listo'
          ? { ...anterior, elementos: quitarDeLaLista(anterior.elementos, (otro) => otro.clave === elemento.clave) }
          : anterior,
      );
      alAvisar({ tipo: 'exito', mensaje: mensajeDeExito });
      refrescarAmigos(); // actualiza el indicador del encabezado y el contador de la pestaña
    } catch (error) {
      const { mensaje, recargar } = clasificarErrorDeAmistad(error);
      alAvisar({ tipo: 'error', mensaje });
      if (recargar) cargarPrimeraPagina();
    } finally {
      setOcupado(null);
    }
  }

  function confirmarEliminacion() {
    const elemento = aEliminar;
    setAEliminar(null);
    if (elemento === null) return;
    void operar(elemento, () => eliminarAmigo(elemento.usuario.id), MENSAJES_AMIGOS.amigoEliminado(elemento.usuario.nombre));
  }

  if (estado.tipo === 'cargando') {
    return <EsqueletoDeLista />;
  }

  if (estado.tipo === 'error') {
    return (
      <div className="aviso-error amigos__error" role="alert">
        <span>{MENSAJES_AMIGOS.errorAlCargar}</span>
        <button type="button" className="boton-secundario" onClick={reintentar}>
          Reintentar
        </button>
      </div>
    );
  }

  if (estado.elementos.length === 0) {
    return <p className="amigos__vacio texto-suave">{MENSAJES_AMIGOS.vacio[pestana]}</p>;
  }

  return (
    <>
      <ul className="amigos__lista">
        {estado.elementos.map((elemento) => (
          <li key={elemento.clave} className="amigos__renglon">
            <Link to={`/usuarios/${elemento.usuario.id}`} className="amigos__usuario">
              <Avatar nombre={elemento.usuario.nombre} fotoUrl={elemento.usuario.fotoUrl} tamano={44} />
              <span className="amigos__nombre">{elemento.usuario.nombre}</span>
            </Link>
            <div className="amigos__acciones">
              <AccionesDelRenglon
                pestana={pestana}
                elemento={elemento}
                ocupado={ocupado === elemento.clave}
                deshabilitado={ocupado !== null}
                alOperar={operar}
                alPedirEliminar={setAEliminar}
              />
            </div>
          </li>
        ))}
      </ul>

      {estado.hayMas && (
        <button
          type="button"
          className="boton-secundario amigos__ver-mas"
          onClick={verMas}
          disabled={estado.cargandoMas}
          aria-busy={estado.cargandoMas}
        >
          {estado.cargandoMas ? 'Cargando…' : 'Ver más'}
        </button>
      )}

      <DialogoDeConfirmacion
        abierto={aEliminar !== null}
        titulo={aEliminar ? MENSAJES_AMIGOS.confirmarEliminar(aEliminar.usuario.nombre) : ''}
        textoConfirmar={TEXTO_CONFIRMAR_ELIMINAR}
        alConfirmar={confirmarEliminacion}
        alCancelar={() => setAEliminar(null)}
      />
    </>
  );
}

interface PropsAcciones {
  pestana: PestanaDeAmigos;
  elemento: Elemento;
  ocupado: boolean;
  deshabilitado: boolean;
  alOperar: (elemento: Elemento, operacion: () => Promise<unknown>, mensajeDeExito: string) => Promise<void>;
  alPedirEliminar: (elemento: Elemento) => void;
}

/** Las opciones de cada renglón según la pestaña: Eliminar (A3), Aceptar y Rechazar (A1 y A2) o Cancelar (A4). */
function AccionesDelRenglon({ pestana, elemento, ocupado, deshabilitado, alOperar, alPedirEliminar }: PropsAcciones) {
  const { nombre } = elemento.usuario;
  const solicitudId = elemento.solicitudId ?? '';

  if (pestana === 'amigos') {
    // Pendiente: CU07 – "Enviar mensaje" desde la lista de amigos
    return (
      <button
        type="button"
        className="boton-secundario boton-secundario--peligro"
        onClick={() => alPedirEliminar(elemento)}
        disabled={deshabilitado}
        aria-label={`Eliminar a ${nombre} de tus amigos`}
      >
        Eliminar
      </button>
    );
  }

  if (pestana === 'recibidas') {
    return (
      <>
        <button
          type="button"
          className="boton-secundario"
          onClick={() => alOperar(elemento, () => rechazarSolicitud(solicitudId), MENSAJES_AMIGOS.solicitudRechazada(nombre))}
          disabled={deshabilitado}
          aria-label={`Rechazar la solicitud de ${nombre}`}
        >
          Rechazar
        </button>
        <button
          type="button"
          className="boton"
          onClick={() => alOperar(elemento, () => aceptarSolicitud(solicitudId), MENSAJES_AMIGOS.solicitudAceptada(nombre))}
          disabled={deshabilitado}
          aria-busy={ocupado}
          aria-label={`Aceptar la solicitud de ${nombre}`}
        >
          Aceptar
        </button>
      </>
    );
  }

  return (
    <button
      type="button"
      className="boton-secundario"
      onClick={() => alOperar(elemento, () => cancelarSolicitud(solicitudId), MENSAJES_AMIGOS.solicitudCancelada(nombre))}
      disabled={deshabilitado}
      aria-busy={ocupado}
      aria-label={`Cancelar la solicitud a ${nombre}`}
    >
      Cancelar
    </button>
  );
}

function EsqueletoDeLista() {
  return (
    <ul className="amigos__lista" role="status" aria-label="Cargando">
      {[0, 1, 2].map((indice) => (
        <li key={indice} className="amigos__renglon">
          <span className="esqueleto__bloque amigos__esqueleto-avatar" />
          <span className="esqueleto__bloque amigos__esqueleto-nombre" />
        </li>
      ))}
    </ul>
  );
}

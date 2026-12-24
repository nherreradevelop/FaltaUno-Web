import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { eliminarAmigo } from '../api/amigos';
import { formatearMes } from '../comun/formato';
import { Avatar } from '../componentes/Avatar';
import { BarraDeBusqueda } from '../componentes/BarraDeBusqueda';
import { BotonDeMensaje } from '../componentes/BotonDeMensaje';
import { DialogoDeConfirmacion } from '../componentes/DialogoDeConfirmacion';
import { IconoEliminarAmigo, IconoMasOpciones, IconoPersona } from '../componentes/Iconos';
import { filtrarPorNombre, MENSAJES_AMIGOS, TEXTO_CONFIRMAR_ELIMINAR } from '../paginas/mensajesAmigos';
import { ErrorDeLista, EsqueletoDeLista, PieVerMas } from './EstadosDeLista';
import type { ElementoDeAmigos, ListaDeAmigos } from './useListaDeAmigos';

/** De a cuántos se muestran, para que el bloque quede parejo con el de solicitudes. */
const AMIGOS_POR_TANDA = 10;

/** CU06 A3: la lista de amigos, con su búsqueda por nombre. */
export function BloqueDeAmigos({ lista }: { lista: ListaDeAmigos }) {
  const [busqueda, setBusqueda] = useState('');
  const [aEliminar, setAEliminar] = useState<ElementoDeAmigos | null>(null);
  useTraerTodosAlBuscar(lista, busqueda);

  function confirmarEliminacion() {
    const amigo = aEliminar;
    setAEliminar(null);
    if (amigo === null) return;
    const { id, nombre } = amigo.usuario;
    void lista.operar(amigo, () => eliminarAmigo(id), MENSAJES_AMIGOS.amigoEliminado(nombre));
  }

  return (
    <section className="tarjeta amigos__bloque amigos__bloque--amigos" aria-label="Tus amigos">
      <BarraDeBusqueda texto={busqueda} etiqueta="Buscar en tus amigos" alCambiar={setBusqueda} />
      <Contenido lista={lista} busqueda={busqueda} alPedirEliminar={setAEliminar} />
      <DialogoDeConfirmacion
        abierto={aEliminar !== null}
        titulo={aEliminar ? MENSAJES_AMIGOS.confirmarEliminar(aEliminar.usuario.nombre) : ''}
        detalle={MENSAJES_AMIGOS.detalleDeEliminar}
        textoConfirmar={TEXTO_CONFIRMAR_ELIMINAR}
        alConfirmar={confirmarEliminacion}
        alCancelar={() => setAEliminar(null)}
      />
    </section>
  );
}

/** Se busca sobre lo ya cargado: al escribir se traen las páginas que falten, para no dejar a nadie afuera. */
function useTraerTodosAlBuscar({ estado, verMas }: ListaDeAmigos, busqueda: string) {
  const traerSiguiente = useRef(verMas);
  traerSiguiente.current = verMas;
  const faltaTraer = estado.tipo === 'listo' && estado.hayMas && !estado.cargandoMas && !estado.errorAlVerMas;
  const estaBuscando = busqueda.trim() !== '';

  useEffect(() => {
    if (estaBuscando && faltaTraer) void traerSiguiente.current();
  }, [estaBuscando, faltaTraer]);
}

interface PropsContenido {
  lista: ListaDeAmigos;
  busqueda: string;
  alPedirEliminar: (amigo: ElementoDeAmigos) => void;
}

function Contenido({ lista, busqueda, alPedirEliminar }: PropsContenido) {
  const { estado } = lista;
  const [tope, setTope] = useState(AMIGOS_POR_TANDA);
  if (estado.tipo === 'cargando') return <EsqueletoDeLista />;
  if (estado.tipo === 'error') return <ErrorDeLista alReintentar={lista.reintentar} />;
  if (estado.elementos.length === 0) return <p className="amigos__vacio texto-suave">{MENSAJES_AMIGOS.vacio.amigos}</p>;

  const encontrados = filtrarPorNombre(estado.elementos, busqueda);
  const visibles = encontrados.slice(0, tope);
  const sinCoincidencias = encontrados.length === 0 && !estado.hayMas;
  const quedanPorVer = encontrados.length > tope || estado.hayMas;

  function verMas() {
    const nuevoTope = tope + AMIGOS_POR_TANDA;
    setTope(nuevoTope);
    if (nuevoTope > encontrados.length) void lista.verMas();
  }

  return (
    <>
      {sinCoincidencias && (
        <p className="amigos__vacio texto-suave" role="status">
          {MENSAJES_AMIGOS.sinCoincidencias}
        </p>
      )}
      <ul className="amigos__lista amigos__lista--columnas">
        {visibles.map((amigo) => (
          <li key={amigo.clave} className="amigos__renglon">
            <Link to={`/usuarios/${amigo.usuario.id}`} className="amigos__usuario">
              <Avatar nombre={amigo.usuario.nombre} fotoUrl={amigo.usuario.fotoUrl} tamano={48} />
              <span className="amigos__datos">
                <span className="amigos__nombre">{amigo.usuario.nombre}</span>
                <span className="amigos__detalle">Amigos desde {formatearMes(amigo.fecha)}</span>
              </span>
            </Link>
            <div className="amigos__acciones">
              <BotonDeMensaje usuarioId={amigo.usuario.id} nombre={amigo.usuario.nombre} />
              <MenuDeAmigo amigo={amigo} deshabilitado={lista.ocupado !== null} alPedirEliminar={alPedirEliminar} />
            </div>
          </li>
        ))}
      </ul>
      {quedanPorVer && (
        <PieVerMas texto="Ver más amigos" cargando={estado.cargandoMas} huboError={estado.errorAlVerMas} alPresionar={verMas} />
      )}
    </>
  );
}

interface PropsMenu {
  amigo: ElementoDeAmigos;
  deshabilitado: boolean;
  alPedirEliminar: (amigo: ElementoDeAmigos) => void;
}

/** "Más opciones" de un amigo. Se cierra al tocar afuera o con Escape. */
function MenuDeAmigo({ amigo, deshabilitado, alPedirEliminar }: PropsMenu) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    function cerrarSiEsAfuera(evento: PointerEvent) {
      if (!contenedor.current?.contains(evento.target as Node)) setAbierto(false);
    }
    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === 'Escape') setAbierto(false);
    }
    document.addEventListener('pointerdown', cerrarSiEsAfuera);
    document.addEventListener('keydown', cerrarConEscape);
    return () => {
      document.removeEventListener('pointerdown', cerrarSiEsAfuera);
      document.removeEventListener('keydown', cerrarConEscape);
    };
  }, [abierto]);

  function eliminar() {
    setAbierto(false);
    alPedirEliminar(amigo);
  }

  return (
    <div className="menu-opciones" ref={contenedor}>
      <button
        type="button"
        className="boton-redondo"
        onClick={() => setAbierto((anterior) => !anterior)}
        disabled={deshabilitado}
        aria-label={`Más opciones para ${amigo.usuario.nombre}`}
        aria-expanded={abierto}
      >
        <IconoMasOpciones />
      </button>
      {abierto && (
        <div className="menu-opciones__lista">
          <Link to={`/usuarios/${amigo.usuario.id}`} className="menu-opciones__item amigos__opcion">
            <IconoPersona />
            Ver perfil
          </Link>
          <button type="button" className="menu-opciones__item menu-opciones__item--peligro amigos__opcion" onClick={eliminar}>
            <IconoEliminarAmigo />
            Eliminar amigo
          </button>
        </div>
      )}
    </div>
  );
}

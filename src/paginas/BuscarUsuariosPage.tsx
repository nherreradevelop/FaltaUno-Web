import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Deporte } from '../api/tipos';
import { listarDeportes } from '../api/deportes';
import { buscarUsuarios, type UsuarioEncontrado } from '../api/usuarios';
import { agregarPagina } from './mensajesAmigos';
import { Avatar } from '../componentes/Avatar';
import { BarraDeBusqueda } from '../componentes/BarraDeBusqueda';
import { formatearValoracion } from '../comun/formato';
import {
  alternarDeporte,
  deportesATexto,
  deportesDesdeTexto,
  errorDelTextoDeBusqueda,
  ESPERA_DE_BUSQUEDA_MS,
  etiquetaDeRelacion,
  MENSAJES_BUSQUEDA,
  mensajeSinResultados,
  textoDeDeportes,
} from './mensajesBusquedaUsuarios';

type EstadoBusqueda =
  | { tipo: 'sinBuscar' }
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | {
      tipo: 'listo';
      usuarios: UsuarioEncontrado[];
      pagina: number;
      hayMas: boolean;
      cargandoMas: boolean;
      errorAlVerMas: boolean;
    };

/**
 * W – CU30 Buscar usuarios: busca mientras se escribe. Lo buscado y los deportes elegidos van en la URL (?texto=&deportes=1,3):
 * al volver del perfil de un resultado (A2) se ve la misma búsqueda.
 */
export function BuscarUsuariosPage() {
  const [parametros, setParametros] = useSearchParams();
  const textoBuscado = (parametros.get('texto') ?? '').trim();
  const deportesElegidos = deportesDesdeTexto(parametros.get('deportes'));
  const claveDeportes = deportesATexto(deportesElegidos);
  const hayBusqueda = errorDelTextoDeBusqueda(textoBuscado) === null;

  const [texto, setTexto] = useState(textoBuscado);
  const [errorDelCampo, setErrorDelCampo] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoBusqueda>({ tipo: 'sinBuscar' });
  const [intento, setIntento] = useState(0);
  /** Cambia con cada búsqueda: un "Ver más" de la anterior no se mezcla con los resultados nuevos. */
  const numeroDeBusqueda = useRef(0);

  // FP pasos 6 y 7, A1 paso 2: cada búsqueda o cambio de deportes vuelve a pedir la primera página
  useEffect(() => {
    if (!hayBusqueda) {
      setEstado({ tipo: 'sinBuscar' });
      return;
    }
    let vigente = true;
    numeroDeBusqueda.current += 1;
    setEstado({ tipo: 'cargando' });
    buscarUsuarios(textoBuscado, deportesDesdeTexto(claveDeportes), 1)
      .then(({ usuarios, hayMas }) => {
        if (vigente) setEstado({ tipo: 'listo', usuarios, pagina: 1, hayMas, cargandoMas: false, errorAlVerMas: false });
      })
      .catch(() => {
        // ER1 (y 429): se informa y se puede reintentar; ER2 lo resuelve el cliente HTTP llevando al login
        if (vigente) setEstado({ tipo: 'error' });
      });
    return () => {
      vigente = false;
    };
  }, [hayBusqueda, textoBuscado, claveDeportes, intento]);

  /** Deja la búsqueda en la URL sin sumar una entrada al historial por cada letra. */
  const confirmar = useCallback(
    (nuevoTexto: string) => {
      const nuevos: Record<string, string> = {};
      if (nuevoTexto !== '') nuevos.texto = nuevoTexto;
      if (claveDeportes !== '') nuevos.deportes = claveDeportes;
      setParametros(nuevos, { replace: true });
    },
    [claveDeportes, setParametros],
  );

  // FP pasos 3 a 5: con una pausa al escribir se busca solo; con menos letras que el mínimo se vuelve al inicio
  useEffect(() => {
    const escrito = errorDelTextoDeBusqueda(texto) === null ? texto.trim() : '';
    if (escrito === textoBuscado) return;
    const temporizador = setTimeout(() => confirmar(escrito), ESPERA_DE_BUSQUEDA_MS);
    return () => clearTimeout(temporizador);
  }, [texto, textoBuscado, confirmar]);

  function cambiarTexto(nuevoTexto: string) {
    setErrorDelCampo(null);
    setTexto(nuevoTexto);
  }

  /** FP paso 4: con Enter se busca sin esperar la pausa. */
  function buscar(evento: FormEvent) {
    evento.preventDefault();
    const error = errorDelTextoDeBusqueda(texto);
    setErrorDelCampo(error);
    if (error === null) confirmar(texto.trim());
  }

  /** A1 paso 1. */
  function cambiarDeporte(id: number) {
    const elegidos = alternarDeporte(deportesElegidos, id);
    const nuevos: Record<string, string> = { texto: textoBuscado };
    if (elegidos.length > 0) nuevos.deportes = deportesATexto(elegidos);
    setParametros(nuevos, { replace: true });
  }

  async function verMas() {
    if (estado.tipo !== 'listo') return;
    const busqueda = numeroDeBusqueda.current;
    setEstado({ ...estado, cargandoMas: true, errorAlVerMas: false });
    try {
      const siguiente = await buscarUsuarios(textoBuscado, deportesElegidos, estado.pagina + 1);
      if (busqueda !== numeroDeBusqueda.current) return;
      setEstado((anterior) =>
        anterior.tipo === 'listo'
          ? {
              ...anterior,
              usuarios: agregarPagina(anterior.usuarios, siguiente.usuarios, (usuario) => usuario.id),
              pagina: anterior.pagina + 1,
              hayMas: siguiente.hayMas,
              cargandoMas: false,
            }
          : anterior,
      );
    } catch {
      if (busqueda !== numeroDeBusqueda.current) return;
      setEstado((anterior) => (anterior.tipo === 'listo' ? { ...anterior, cargandoMas: false, errorAlVerMas: true } : anterior));
    }
  }

  return (
    <main className="busqueda-usuarios">
      <Link to="/amigos" className="boton-enlace busqueda-usuarios__volver">
        ← Amigos
      </Link>
      <h1>Buscar usuarios</h1>

      <section className="tarjeta busqueda-usuarios__contenido">
        {/* FP paso 2 */}
        <form className="busqueda-usuarios__formulario" onSubmit={buscar} noValidate role="search">
          <BarraDeBusqueda
            texto={texto}
            etiqueta="Buscar por nombre"
            alCambiar={cambiarTexto}
            idDelError={errorDelCampo !== null ? 'busqueda-usuarios-error' : undefined}
          />
          {errorDelCampo !== null && (
            <span id="busqueda-usuarios-error" className="campo__error">
              {errorDelCampo}
            </span>
          )}
        </form>

        {hayBusqueda && <FiltroDeDeportes elegidos={deportesElegidos} alCambiar={cambiarDeporte} />}

        <Resultados
          estado={estado}
          hayFiltroDeDeportes={deportesElegidos.length > 0}
          alReintentar={() => setIntento((anterior) => anterior + 1)}
          alVerMas={verMas}
        />
      </section>
    </main>
  );
}

/** A1: chips con los deportes activos. Si el catálogo no carga, la búsqueda sigue funcionando sin filtro. */
function FiltroDeDeportes({ elegidos, alCambiar }: { elegidos: number[]; alCambiar: (id: number) => void }) {
  const [deportes, setDeportes] = useState<Deporte[]>([]);

  useEffect(() => {
    let vigente = true;
    listarDeportes()
      .then((lista) => {
        if (vigente) setDeportes(lista);
      })
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, []);

  if (deportes.length === 0) return null;

  return (
    <fieldset className="busqueda-usuarios__filtro">
      <legend className="texto-suave">Practica</legend>
      <div className="filtros__chips">
        {deportes.map((deporte) => (
          <button
            key={deporte.id}
            type="button"
            className="chip"
            aria-pressed={elegidos.includes(deporte.id)}
            onClick={() => alCambiar(deporte.id)}
          >
            {deporte.nombre}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

interface PropsResultados {
  estado: EstadoBusqueda;
  hayFiltroDeDeportes: boolean;
  alReintentar: () => void;
  alVerMas: () => void;
}

function Resultados({ estado, hayFiltroDeDeportes, alReintentar, alVerMas }: PropsResultados) {
  if (estado.tipo === 'sinBuscar') {
    return <p className="texto-suave busqueda-usuarios__aviso">{MENSAJES_BUSQUEDA.inicio}</p>;
  }

  if (estado.tipo === 'cargando') {
    return (
      <ul className="amigos__lista" role="status" aria-label="Buscando">
        {[0, 1, 2].map((indice) => (
          <li key={indice} className="amigos__renglon">
            <span className="esqueleto__bloque amigos__esqueleto-avatar" />
            <span className="esqueleto__bloque amigos__esqueleto-nombre" />
          </li>
        ))}
      </ul>
    );
  }

  if (estado.tipo === 'error') {
    return (
      <div className="aviso-error amigos__error" role="alert">
        <span>{MENSAJES_BUSQUEDA.errorAlBuscar}</span>
        <button type="button" className="boton-secundario" onClick={alReintentar}>
          Reintentar
        </button>
      </div>
    );
  }

  // E1
  if (estado.usuarios.length === 0) {
    return (
      <p className="texto-suave busqueda-usuarios__aviso" role="status">
        {mensajeSinResultados(hayFiltroDeDeportes)}
      </p>
    );
  }

  return (
    <>
      <ul className="amigos__lista" aria-label="Usuarios encontrados">
        {estado.usuarios.map((usuario) => (
          <li key={usuario.id} className="amigos__renglon">
            <RenglonDeUsuario usuario={usuario} />
          </li>
        ))}
      </ul>
      {estado.errorAlVerMas && (
        <p className="aviso-error" role="alert">
          {MENSAJES_BUSQUEDA.errorAlVerMas}
        </p>
      )}
      {estado.hayMas && (
        <button type="button" className="boton-secundario amigos__ver-mas" onClick={alVerMas} disabled={estado.cargandoMas}>
          {estado.cargandoMas ? 'Cargando…' : 'Ver más'}
        </button>
      )}
    </>
  );
}

/** FP paso 7 y A2: nombre, foto, deportes, valoración y relación; al seleccionarlo se abre su perfil. */
function RenglonDeUsuario({ usuario }: { usuario: UsuarioEncontrado }) {
  const relacion = etiquetaDeRelacion(usuario.relacion);
  const deportes = textoDeDeportes(usuario.deportes);
  return (
    <Link to={`/usuarios/${usuario.id}`} className="amigos__usuario busqueda-usuarios__usuario">
      <Avatar nombre={usuario.nombre} fotoUrl={usuario.fotoUrl} tamano={44} />
      <span className="busqueda-usuarios__datos">
        <span className="busqueda-usuarios__fila">
          <span className="amigos__nombre">{usuario.nombre}</span>
          {relacion !== null && <span className="busqueda-usuarios__relacion">{relacion}</span>}
        </span>
        <span className="busqueda-usuarios__detalle texto-suave">
          {usuario.valoracionPromedio === null ? (
            'Sin valoraciones'
          ) : (
            <span aria-label={`Valoración promedio ${formatearValoracion(usuario.valoracionPromedio)} de 5`}>
              ★ {formatearValoracion(usuario.valoracionPromedio)}
            </span>
          )}
          {deportes !== '' && <span> · {deportes}</span>}
        </span>
      </span>
    </Link>
  );
}

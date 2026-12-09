import { useEffect, useRef, useState } from 'react';
import { buscarActividades } from '../api/actividades';
import type { ActividadEncontrada, FiltrosDeBusqueda, GrupoDeActividades, UbicacionDelUsuario } from '../api/tipos';
import { useSesion } from '../sesion/SesionContexto';
import { suscribirActualizacionDeActividades } from './actualizacionesActividades';
import { mensajeDeErrorDeBusqueda } from '../paginas/mensajesExplorar';

interface EstadoResultados {
  clave: string;
  actividades: ActividadEncontrada[];
  paginaPedida: number;
  paginaCargada: number;
  hayMas: boolean;
  hayIniciadasHoy: boolean;
  cargando: boolean;
  error: string | null;
}
const estadoInicial = (clave: string): EstadoResultados => ({
  clave,
  actividades: [],
  paginaPedida: 1,
  paginaCargada: 0,
  hayMas: false,
  hayIniciadasHoy: false,
  cargando: true,
  error: null,
});

export type ResultadoDeGrupo = ReturnType<typeof useActividadesPorGrupo>;

/** true cuando la primera página de la sección ya respondió (con actividades, vacía o con error). */
export function terminoLaPrimeraCarga(resultado: ResultadoDeGrupo): boolean {
  return resultado.paginaCargada > 0 || resultado.error !== null;
}

/** Una consulta paginada por sección; descarta respuestas de filtros anteriores y reinicia desde la página 1. */
export function useActividadesPorGrupo(
  grupo: GrupoDeActividades,
  filtros: FiltrosDeBusqueda | null,
  ubicacion: UbicacionDelUsuario | null,
  actualizacion = 0,
) {
  const { sesion } = useSesion();
  const usuarioId = sesion?.usuario.id;
  const [revision, setRevision] = useState(0);
  const revisionCargada = useRef(0);
  const clave = JSON.stringify({ usuarioId, grupo, filtros, ubicacion, actualizacion });
  const [estado, setEstado] = useState<EstadoResultados>(() => estadoInicial(clave));
  const [intento, setIntento] = useState(0);
  const actual = estado.clave === clave ? estado : estadoInicial(clave);
  const pagina = actual.paginaPedida;

  useEffect(() => {
    if (!usuarioId) return;
    return suscribirActualizacionDeActividades(usuarioId, () => setRevision((anterior) => anterior + 1));
  }, [usuarioId]);

  useEffect(() => {
    const consulta = JSON.parse(clave) as {
      grupo: GrupoDeActividades;
      filtros: FiltrosDeBusqueda | null;
      ubicacion: UbicacionDelUsuario | null;
    };
    const filtrosDeConsulta = consulta.filtros;
    if (!filtrosDeConsulta) return;
    let vigente = true;
    setEstado((anterior) => ({ ...(anterior.clave === clave ? anterior : estadoInicial(clave)), cargando: true, error: null }));
    // CU10 → CU08: un alta refresca las páginas visibles manteniendo las tarjetas y los filtros.
    // Solo paginar pide una página nueva; refrescar reemplaza los datos para evitar duplicados.
    const reemplazar = pagina === 1 || revisionCargada.current !== revision;
    const paginas = reemplazar ? Array.from({ length: pagina }, (_, indice) => indice + 1) : [pagina];
    Promise.all(paginas.map((numero) => buscarActividades(filtrosDeConsulta, numero, consulta.ubicacion, consulta.grupo)))
      .then((resultados) => {
        if (!vigente) return;
        const ultima = resultados[resultados.length - 1];
        if (!ultima) return;
        revisionCargada.current = revision;
        const actividades = resultados.flatMap((resultado) => resultado.actividades);
        setEstado((anterior) => ({
          ...anterior,
          actividades: reemplazar ? actividades : [...anterior.actividades, ...actividades],
          paginaCargada: ultima.pagina,
          hayMas: ultima.hayMas,
          hayIniciadasHoy: ultima.hayIniciadasHoy === true,
          cargando: false,
        }));
      })
      .catch((error: unknown) => {
        if (vigente) setEstado((anterior) => ({ ...anterior, cargando: false, error: mensajeDeErrorDeBusqueda(error) }));
      });
    return () => {
      vigente = false;
    };
  }, [clave, pagina, intento, revision]);

  return {
    ...actual,
    reintentar: () => setIntento((anterior) => anterior + 1),
    verMas: () => {
      if (!actual.hayMas || actual.cargando || actual.error) return;
      setEstado({ ...actual, paginaPedida: actual.paginaCargada + 1 });
    },
  };
}

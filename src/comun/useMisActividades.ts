import { useCallback, useEffect, useState } from 'react';
import { obtenerMisActividades } from '../api/misActividades';
import type { ActividadPropia, EstadoVigente } from '../api/tipos';
import { MENSAJE_FALLA_MIS_ACTIVIDADES, unirMisActividades } from './misActividades';

/** CU14: una sección de "Mis actividades" (un estado), paginada, con reintentos y sin perder resultados por una falla. */
export function useMisActividades(estado: EstadoVigente) {
  const [actividades, setActividades] = useState<ActividadPropia[]>([]);
  const [consulta, setConsulta] = useState({ pagina: 1, intento: 0 });
  const [paginaCargada, setPaginaCargada] = useState(0);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError(null);
    obtenerMisActividades(consulta.pagina, estado)
      .then((resultado) => {
        if (!vigente) return;
        setActividades((anteriores) =>
          consulta.pagina === 1 ? resultado.actividades : unirMisActividades(anteriores, resultado.actividades),
        );
        setPaginaCargada(resultado.pagina);
        setHayMas(resultado.hayMas);
      })
      .catch(() => {
        if (vigente) setError(MENSAJE_FALLA_MIS_ACTIVIDADES);
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [consulta, estado]);

  const actualizar = useCallback(() => {
    setCargando(true);
    setError(null);
    setConsulta((anterior) => ({ pagina: 1, intento: anterior.intento + 1 }));
  }, []);

  function reintentar() {
    setCargando(true);
    setError(null);
    setConsulta((anterior) => ({ ...anterior, intento: anterior.intento + 1 }));
  }

  function verMas() {
    if (cargando || error || !hayMas) return;
    setCargando(true);
    setConsulta((anterior) => ({ pagina: paginaCargada + 1, intento: anterior.intento + 1 }));
  }

  return { actividades, cargando, error, hayMas, actualizar, reintentar, verMas };
}

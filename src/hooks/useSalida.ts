import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorApi } from '../api/cliente';
import {
  consultarSalida,
  resolverGastoAlSalir,
  salirDeActividad,
  type ResolucionDeGasto,
  type SalidaDeActividad,
} from '../api/salida';

const MENSAJE_FALLA = 'No pudimos completar la salida. Probá de nuevo.'; // CU12 ER1

export interface ModeloSalida {
  /** null mientras se consulta por primera vez o si la consulta falló. */
  salida: SalidaDeActividad | null;
  error: string;
  ocupado: boolean;
  consultar: () => Promise<void>;
  resolverGasto: (gastoId: string, resolucion: ResolucionDeGasto) => Promise<void>;
  /** true si ya no forma parte de la actividad. */
  salir: () => Promise<boolean>;
}

/** CU12 V2: qué falta para salir, resolver los gastos pagados y confirmar la salida. */
export function useSalida(actividadId: string): ModeloSalida {
  const [salida, setSalida] = useState<SalidaDeActividad | null>(null);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(true);
  const vigente = useRef(true);

  const consultar = useCallback(async () => {
    setOcupado(true);
    setError('');
    try {
      const situacion = await consultarSalida(actividadId);
      if (vigente.current) setSalida(situacion);
    } catch (fallo) {
      if (vigente.current) setError(mensajeDe(fallo));
    } finally {
      if (vigente.current) setOcupado(false);
    }
  }, [actividadId]);

  useEffect(() => {
    vigente.current = true;
    void consultar();
    return () => {
      vigente.current = false;
    };
  }, [consultar]);

  async function resolverGasto(gastoId: string, resolucion: ResolucionDeGasto) {
    setOcupado(true);
    setError('');
    try {
      setSalida(await resolverGastoAlSalir(actividadId, gastoId, resolucion));
      setOcupado(false);
    } catch (fallo) {
      await actualizarTrasFallo(fallo);
    }
  }

  async function salir(): Promise<boolean> {
    setOcupado(true);
    setError('');
    try {
      await salirDeActividad(actividadId);
      return true;
    } catch (fallo) {
      await actualizarTrasFallo(fallo);
      return false;
    }
  }

  /** E4: algo cambió mientras tanto (un gasto nuevo, por ejemplo); muestra la situación actual junto con el motivo. */
  async function actualizarTrasFallo(fallo: unknown) {
    if (fallo instanceof ErrorApi && fallo.estado === 409) await consultar();
    if (!vigente.current) return;
    setError(mensajeDe(fallo));
    setOcupado(false);
  }

  return { salida, error, ocupado, consultar, resolverGasto, salir };
}

function mensajeDe(error: unknown): string {
  if (error instanceof ErrorApi && !error.esFallaTecnica()) return error.message;
  return MENSAJE_FALLA;
}

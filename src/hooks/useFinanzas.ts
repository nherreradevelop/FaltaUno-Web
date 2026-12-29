import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorApi } from '../api/cliente';
import { obtenerFinanzas, type Finanzas } from '../api/finanzas';
import {
  consultarOperacionGasto,
  enviarGasto,
  type DatosGasto,
  type Gasto,
  type IntentoGasto,
  type ResultadoGasto,
} from '../api/gastos';
import {
  consultarOperacionPago,
  enviarPago,
  type DatosPago,
  type IntentoPago,
  type Pago,
  type ResultadoPago,
} from '../api/pagos';
import { useActualizacionFinanciera } from './useActualizacionFinanciera';
import { useOperacion, type AccionFinanciera, type DefinicionDeOperacion, type EstadoOperacion } from './useOperacion';

const OPERACION_GASTO: DefinicionDeOperacion<IntentoGasto, ResultadoGasto> = {
  tipo: 'gasto',
  enviar: enviarGasto,
  consultar: consultarOperacionGasto,
  confirmacion: { registrar: 'Gasto agregado.', editar: 'Gasto actualizado.', eliminar: 'Gasto eliminado.' },
};
const OPERACION_PAGO: DefinicionDeOperacion<IntentoPago, ResultadoPago> = {
  tipo: 'pago',
  enviar: enviarPago,
  consultar: consultarOperacionPago,
  confirmacion: { registrar: 'Pago guardado.', editar: 'Pago actualizado.', eliminar: 'Pago eliminado.' },
};

export interface ModeloFinanzas {
  /** null hasta la primera carga. Los movimientos incluyen las páginas ya pedidas. */
  finanzas: Finanzas | null;
  cargando: boolean;
  cargandoMas: boolean;
  /** No se pudieron cargar los datos (CU34 ER1). */
  falla: string;
  /** Confirmación de la última operación. */
  aviso: string;
  recargar: () => Promise<void>;
  verMas: () => Promise<void>;
  gasto: EstadoOperacion;
  pago: EstadoOperacion;
  guardarGasto: (accion: AccionFinanciera, datos: DatosGasto | null, gasto: Gasto | null) => Promise<boolean>;
  guardarPago: (accion: AccionFinanciera, datos: DatosPago | null, pago: Pago | null) => Promise<boolean>;
}

/** CU34: gastos, pagos y saldos de una actividad, siempre al día. Se usa una vez por pantalla y se comparte. */
export function useFinanzas(actividadId: string, habilitado: boolean): ModeloFinanzas {
  const [finanzas, setFinanzas] = useState<Finanzas | null>(null);
  const [cargando, setCargando] = useState(habilitado);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [falla, setFalla] = useState('');
  const [aviso, setAviso] = useState('');
  const consultaActual = useRef(0);

  /** Al salir de la pantalla, lo que todavía no respondió ya no importa. */
  const descartarRespuestas = useCallback(() => {
    consultaActual.current++;
  }, []);

  /** segundoPlano: llegó un cambio de otra persona; si falla, se sigue mostrando lo que había. */
  const recargar = useCallback(
    async (segundoPlano = false) => {
      const consulta = ++consultaActual.current;
      if (!segundoPlano) {
        setCargando(true);
        setFalla('');
      }
      try {
        const datos = await obtenerFinanzas(actividadId);
        if (consulta !== consultaActual.current) return;
        setFinanzas(datos);
        setFalla('');
      } catch (error) {
        if (consulta === consultaActual.current && !segundoPlano) setFalla(mensajeDeFalla(error));
      } finally {
        if (consulta === consultaActual.current) setCargando(false);
      }
    },
    [actividadId],
  );

  useEffect(() => {
    if (!habilitado) return;
    void recargar();
    return descartarRespuestas;
  }, [recargar, descartarRespuestas, habilitado]);

  const actualizarEnSegundoPlano = useCallback(() => recargar(true), [recargar]);
  useActualizacionFinanciera(actividadId, actualizarEnSegundoPlano, habilitado);

  const terminarOperacion = useCallback(
    async (mensaje: string) => {
      setAviso(mensaje);
      await recargar(true);
    },
    [recargar],
  );
  const { enviar: enviarIntentoGasto, ...gasto } = useOperacion(
    actividadId,
    OPERACION_GASTO,
    terminarOperacion,
    actualizarEnSegundoPlano,
  );
  const { enviar: enviarIntentoPago, ...pago } = useOperacion(
    actividadId,
    OPERACION_PAGO,
    terminarOperacion,
    actualizarEnSegundoPlano,
  );

  async function verMas() {
    const cursor = finanzas?.siguienteCursor;
    if (!cursor || cargandoMas) return;
    const consulta = consultaActual.current;
    setCargandoMas(true);
    try {
      const pagina = await obtenerFinanzas(actividadId, cursor);
      if (consulta !== consultaActual.current) return; // mientras tanto se recargó la lista
      setFinanzas((actual) => actual && { ...pagina, movimientos: [...actual.movimientos, ...pagina.movimientos] });
    } catch (error) {
      setFalla(mensajeDeFalla(error));
    } finally {
      setCargandoMas(false);
    }
  }

  return {
    finanzas,
    cargando,
    cargandoMas,
    falla,
    aviso,
    recargar: () => recargar(),
    verMas,
    gasto,
    pago,
    guardarGasto: (accion, datos, original) => {
      setAviso('');
      return enviarIntentoGasto({ accion, datos, gasto: original });
    },
    guardarPago: (accion, datos, original) => {
      setAviso('');
      return enviarIntentoPago({ accion, datos, pago: original });
    },
  };
}

function mensajeDeFalla(error: unknown): string {
  return error instanceof ErrorApi ? error.message : 'No pudimos cargar los gastos. Probá de nuevo.';
}

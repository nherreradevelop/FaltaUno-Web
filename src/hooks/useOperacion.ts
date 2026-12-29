import { useRef, useState } from 'react';
import { ErrorApi } from '../api/cliente';
import { useSesion } from '../sesion/SesionContexto';

export type AccionFinanciera = 'registrar' | 'editar' | 'eliminar';
interface Intento {
  clave: string;
  accion: AccionFinanciera;
}
interface Resultado {
  sinCambios: boolean;
}

/** Qué cambia entre un gasto y un pago: sus endpoints y sus textos. */
export interface DefinicionDeOperacion<I extends Intento, R extends Resultado> {
  tipo: 'gasto' | 'pago';
  enviar: (actividadId: string, intento: I) => Promise<R>;
  consultar: (actividadId: string, clave: string) => Promise<{ estado: 'confirmada'; resultado: R } | { estado: 'noRegistrada' }>;
  confirmacion: Record<AccionFinanciera, string>;
}

export interface EstadoOperacion {
  ocupado: boolean;
  error: string;
  codigo: string;
  campos: Record<string, string>;
  /** Quedó una operación sin saber si se guardó: no se puede empezar otra hasta resolverla. */
  estaPendiente: boolean;
  puedeReintentar: boolean;
  verificar: () => Promise<boolean>;
  reintentar: () => Promise<boolean>;
  limpiarError: () => void;
}

// Conserva la intención al cambiar de pantalla, aislada por usuario y actividad, sin guardar tokens.
const pendientes = new Map<string, unknown>();

/**
 * CU23 a CU26 (RNF-23): registrar, editar o eliminar un gasto o pago. Si no se sabe cómo terminó, conserva la misma
 * clave y los mismos datos, y primero verifica el resultado antes de dejar reenviar.
 */
export function useOperacion<I extends Intento, R extends Resultado>(
  actividadId: string,
  definicion: DefinicionDeOperacion<I, R>,
  alTerminar: (aviso: string) => Promise<void>,
  alCambiarEnElServidor: () => Promise<void>,
): EstadoOperacion & { enviar: (datos: Omit<I, 'clave'>) => Promise<boolean> } {
  const { sesion } = useSesion();
  const ambito = `${sesion?.usuario.id ?? ''}:${actividadId}:${definicion.tipo}`;
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [codigo, setCodigo] = useState('');
  const [campos, setCampos] = useState<Record<string, string>>({});
  const [pendiente, setPendiente] = useState<I | null>(() => (pendientes.get(ambito) as I | undefined) ?? null);
  const [puedeReintentar, setPuedeReintentar] = useState(false);
  const enCurso = useRef(false);

  function guardarPendiente(intento: I | null) {
    if (intento) pendientes.set(ambito, intento);
    else pendientes.delete(ambito);
    setPendiente(intento);
    setPuedeReintentar(false);
  }

  function limpiarError() {
    setError('');
    setCodigo('');
    setCampos({});
  }

  async function completar(resultado: R, accion: AccionFinanciera) {
    guardarPendiente(null);
    limpiarError();
    await alTerminar(resultado.sinCambios ? 'No había cambios para guardar.' : definicion.confirmacion[accion]);
  }

  async function ejecutar(intento: I): Promise<boolean> {
    if (enCurso.current) return false;
    enCurso.current = true;
    setOcupado(true);
    limpiarError();
    guardarPendiente(intento);
    try {
      await completar(await definicion.enviar(actividadId, intento), intento.accion);
      return true;
    } catch (fallo) {
      await informarFallo(fallo);
      return false;
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  }

  async function informarFallo(fallo: unknown) {
    const esIncierto = !(fallo instanceof ErrorApi) || fallo.esFallaTecnica();
    if (esIncierto) {
      setError('No pudimos confirmar si se guardó. Tus datos siguen acá: verificá el resultado antes de volver a enviarlos.');
      return;
    }
    guardarPendiente(null);
    setError(fallo.message);
    setCampos(fallo.campos ?? {});
    setCodigo(fallo.codigo);
    if ([403, 404, 409].includes(fallo.estado)) await alCambiarEnElServidor();
  }

  async function enviar(datos: Omit<I, 'clave'>): Promise<boolean> {
    if (pendiente || enCurso.current) return false;
    return ejecutar({ ...datos, clave: nuevaClaveDeOperacion(definicion.tipo) } as I);
  }

  async function verificar(): Promise<boolean> {
    if (!pendiente || enCurso.current) return false;
    enCurso.current = true;
    setOcupado(true);
    try {
      const consulta = await definicion.consultar(actividadId, pendiente.clave);
      if (consulta.estado === 'confirmada') {
        await completar(consulta.resultado, pendiente.accion);
        return true;
      }
      setPuedeReintentar(true);
      setError('Todavía no figura guardado. Podés volver a enviarlo, sin riesgo de que quede repetido.');
      return false;
    } catch {
      setError('Todavía no pudimos saber si se guardó. Probá verificar de nuevo en un momento.');
      return false;
    } finally {
      enCurso.current = false;
      setOcupado(false);
    }
  }

  async function reintentar(): Promise<boolean> {
    return pendiente && puedeReintentar ? ejecutar(pendiente) : false;
  }

  return {
    ocupado,
    error,
    codigo,
    campos,
    estaPendiente: pendiente !== null,
    puedeReintentar,
    enviar,
    verificar,
    reintentar,
    limpiarError,
  };
}

/** Clave de correlación, no credencial: combina tiempo y tres componentes aleatorios para funcionar en Hermes. */
function nuevaClaveDeOperacion(tipo: string): string {
  const aleatorio = [0, 1, 2].map(() => Math.random().toString(36).slice(2)).join('_');
  return `${tipo}_${Date.now().toString(36)}_${aleatorio}`;
}

import type { EstadoOperacion } from '../hooks/useOperacion';

interface Props {
  operacion: EstadoOperacion;
  /** Se confirmó que quedó guardada: la pantalla puede cerrar el formulario. */
  alConfirmar?: () => void;
}

/** Error de un gasto o pago. Si no se sabe si se guardó, deja verificarlo antes de volver a enviarlo (RNF-23). */
export function AvisoDeOperacion({ operacion, alConfirmar }: Props) {
  if (!operacion.error && !operacion.estaPendiente) return null;

  async function resolver(accion: () => Promise<boolean>) {
    if (await accion()) alConfirmar?.();
  }

  if (!operacion.estaPendiente) {
    return (
      <p className="aviso-error" role="alert">
        {operacion.error}
      </p>
    );
  }
  if (operacion.ocupado && !operacion.error) return null; // el botón ya muestra que se está guardando
  return (
    <div className="aviso-info finanzas__pendiente" role="alert">
      <p>{operacion.error || 'Quedó una operación sin confirmar.'}</p>
      <div className="finanzas__acciones">
        <button
          type="button"
          className="boton-secundario"
          disabled={operacion.ocupado}
          onClick={() => void resolver(operacion.verificar)}
        >
          Verificar resultado
        </button>
        {operacion.puedeReintentar && (
          <button
            type="button"
            className="boton-secundario"
            disabled={operacion.ocupado}
            onClick={() => void resolver(operacion.reintentar)}
          >
            Volver a enviar
          </button>
        )}
      </div>
    </div>
  );
}

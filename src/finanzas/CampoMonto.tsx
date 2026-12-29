interface Props {
  id: string;
  etiqueta: string;
  valor: string;
  error?: string;
  /** Aclaración debajo del monto ("Te debe $ 600…"). */
  ayuda?: string;
  soloLectura?: boolean;
  alCambiar: (valor: string) => void;
  alSalir?: () => void;
}

/** Monto grande, lo primero que se completa en un gasto o un pago. */
export function CampoMonto({ id, etiqueta, valor, error, ayuda, soloLectura = false, alCambiar, alSalir }: Props) {
  const idMensaje = `${id}-mensaje`;
  return (
    <div className="campo-monto">
      <label htmlFor={id} className="sr-only">
        {etiqueta}
      </label>
      <div className="campo-monto__fila">
        <span aria-hidden="true">$</span>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          autoFocus
          size={Math.max(valor.length, 1)}
          value={valor}
          readOnly={soloLectura}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? idMensaje : undefined}
          onChange={(evento) => alCambiar(evento.target.value)}
          onBlur={alSalir}
        />
      </div>
      {(error || ayuda) && (
        <p id={idMensaje} className={error ? 'campo__error' : 'texto-suave'}>
          {error ?? ayuda}
        </p>
      )}
    </div>
  );
}

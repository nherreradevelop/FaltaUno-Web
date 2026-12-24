import { IconoBuscar } from './Iconos';

interface PropsBarra {
  texto: string;
  /** Nombre del campo: es el placeholder y la etiqueta accesible. */
  etiqueta: string;
  alCambiar: (texto: string) => void;
  /** Id del mensaje de error del campo, si hay uno. */
  idDelError?: string;
}

/** Barra de búsqueda en píldora, con la lupa a la izquierda. */
export function BarraDeBusqueda({ texto, etiqueta, alCambiar, idDelError }: PropsBarra) {
  return (
    <label className="barra-busqueda">
      <IconoBuscar />
      <input
        type="search"
        value={texto}
        onChange={(evento) => alCambiar(evento.target.value)}
        placeholder={etiqueta}
        aria-label={etiqueta}
        aria-invalid={idDelError !== undefined}
        aria-describedby={idDelError}
        autoComplete="off"
      />
    </label>
  );
}

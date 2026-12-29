import { useEffect, useRef, type ReactNode } from 'react';
import { IconoCerrar } from './Iconos';

interface PropsVentana {
  titulo: string;
  alCerrar: () => void;
  /** Controles junto al título (por ejemplo, las pestañas). */
  encabezado?: ReactNode;
  ancha?: boolean;
  /** false en los formularios: un clic afuera no pierde lo escrito. */
  cierraAlTocarAfuera?: boolean;
  children: ReactNode;
}

/**
 * Ventana modal con título y botón para cerrar. Se muestra mientras está montada; el <dialog> maneja el foco.
 * También se cierra con Escape o tocando afuera.
 */
export function Ventana({ titulo, alCerrar, encabezado, ancha = false, cierraAlTocarAfuera = true, children }: PropsVentana) {
  const referencia = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = referencia.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  return (
    <dialog
      ref={referencia}
      className={ancha ? 'dialogo ventana ventana--ancha' : 'dialogo ventana'}
      aria-label={titulo}
      onCancel={(evento) => {
        evento.preventDefault();
        alCerrar();
      }}
      onClick={(evento) => {
        if (cierraAlTocarAfuera && evento.target === evento.currentTarget) alCerrar();
      }}
    >
      <div className="ventana__contenido">
        <div className="ventana__encabezado">
          <h2>{titulo}</h2>
          {encabezado}
          <button type="button" className="boton-redondo ventana__cerrar" onClick={alCerrar} aria-label="Cerrar">
            <IconoCerrar />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

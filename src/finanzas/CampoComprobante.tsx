import { useRef, useState } from 'react';
import { ErrorApi } from '../api/cliente';
import { subirComprobante } from '../api/comprobantes';
import type { Comprobante } from '../api/gastos';
import { IconoComprobante } from '../componentes/Iconos';
import { problemaDelArchivo, TIPOS_DE_COMPROBANTE } from '../comun/comprobantes';
import { VisorDeComprobante } from './VisorDeComprobante';

interface Props {
  actividadId: string;
  valor: Comprobante | null;
  obligatorio: boolean;
  deshabilitado: boolean;
  error?: string;
  alCambiar: (comprobante: Comprobante | null) => void;
  /** Mientras sube no se puede guardar el gasto. */
  alSubir: (estaSubiendo: boolean) => void;
}

/** CU23 paso 7 y CU26 paso 5: foto o PDF. Se sube al elegirlo, así al guardar solo falta el gasto. */
export function CampoComprobante({ actividadId, valor, obligatorio, deshabilitado, error, alCambiar, alSubir }: Props) {
  const selector = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [falla, setFalla] = useState('');
  const [viendo, setViendo] = useState(false);
  const mensaje = falla || error;

  async function subir(archivo: File | undefined) {
    if (!archivo) return;
    const problema = problemaDelArchivo(archivo);
    setFalla(problema ?? '');
    if (problema) return;
    setSubiendo(true);
    alSubir(true);
    try {
      alCambiar(await subirComprobante(actividadId, archivo));
    } catch (fallo) {
      setFalla(fallo instanceof ErrorApi ? fallo.message : 'No pudimos subir el comprobante. Probá de nuevo.');
    } finally {
      setSubiendo(false);
      alSubir(false);
    }
  }

  return (
    <div className="comprobante">
      <input
        ref={selector}
        type="file"
        accept={TIPOS_DE_COMPROBANTE.join(',')}
        hidden
        onChange={(evento) => {
          void subir(evento.target.files?.[0]);
          evento.target.value = ''; // permite volver a elegir el mismo archivo después de un error
        }}
      />
      {valor && !subiendo ? (
        <div className="comprobante__adjunto">
          <IconoComprobante />
          <strong>Comprobante adjunto</strong>
          <button type="button" className="boton-enlace" onClick={() => setViendo(true)}>
            Ver
          </button>
          <button type="button" className="boton-enlace" disabled={deshabilitado} onClick={() => selector.current?.click()}>
            Cambiar
          </button>
          {!obligatorio && (
            <button type="button" className="boton-enlace" disabled={deshabilitado} onClick={() => alCambiar(null)}>
              Quitar
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          className={mensaje ? 'comprobante__agregar comprobante__agregar--error' : 'comprobante__agregar'}
          disabled={deshabilitado || subiendo}
          aria-busy={subiendo}
          aria-describedby={mensaje ? 'comprobante-error' : undefined}
          onClick={() => selector.current?.click()}
        >
          {subiendo ? <span className="indicador-giratorio" aria-hidden="true" /> : <IconoComprobante />}
          <span>
            <strong>{subiendo ? 'Subiendo comprobante…' : 'Agregar comprobante'}</strong>
            <small>{obligatorio ? 'Lo pide quien organiza' : 'Opcional'}</small>
          </span>
        </button>
      )}
      {mensaje && (
        <p id="comprobante-error" className="campo__error" role="alert">
          {mensaje}
        </p>
      )}
      {viendo && valor && <VisorDeComprobante actividadId={actividadId} comprobante={valor} alCerrar={() => setViendo(false)} />}
    </div>
  );
}

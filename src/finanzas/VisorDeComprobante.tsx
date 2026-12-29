import { useEffect, useState } from 'react';
import { ErrorApi } from '../api/cliente';
import { descargarComprobante } from '../api/comprobantes';
import type { Comprobante } from '../api/gastos';
import { Ventana } from '../componentes/Ventana';

interface Props {
  actividadId: string;
  comprobante: Comprobante;
  alCerrar: () => void;
}

/** Muestra la foto, o deja abrir el PDF. El archivo es privado: se descarga con la sesión y vive solo en esta ventana. */
export function VisorDeComprobante({ actividadId, comprobante, alCerrar }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    let urlLocal: string | null = null;
    setError('');
    descargarComprobante(actividadId, comprobante.id)
      .then((archivo) => {
        if (!vigente) return;
        urlLocal = URL.createObjectURL(archivo);
        setUrl(urlLocal);
      })
      .catch((fallo: unknown) => {
        if (vigente) setError(fallo instanceof ErrorApi ? fallo.message : 'No pudimos abrir el comprobante.');
      });
    return () => {
      vigente = false;
      if (urlLocal) URL.revokeObjectURL(urlLocal);
    };
  }, [actividadId, comprobante.id, intento]);

  return (
    <Ventana titulo="Comprobante" alCerrar={alCerrar}>
      <div className="visor-comprobante ventana__cuerpo ventana__cuerpo--alto">
        {error && (
          <div className="aviso-error" role="alert">
            <p>{error}</p>
            <button type="button" className="boton-secundario" onClick={() => setIntento((anterior) => anterior + 1)}>
              Reintentar
            </button>
          </div>
        )}
        {!url && !error && (
          <p className="texto-suave" role="status">
            Abriendo comprobante…
          </p>
        )}
        {url && comprobante.tipo !== 'application/pdf' && <img src={url} alt="Comprobante" />}
        {url && comprobante.tipo === 'application/pdf' && (
          <a className="boton enlace-boton" href={url} target="_blank" rel="noopener noreferrer">
            Abrir PDF
          </a>
        )}
      </div>
    </Ventana>
  );
}

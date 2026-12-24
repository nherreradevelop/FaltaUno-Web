import { MENSAJES_AMIGOS } from '../paginas/mensajesAmigos';

export function EsqueletoDeLista() {
  return (
    <ul className="amigos__lista" role="status" aria-label="Cargando">
      {[0, 1, 2].map((indice) => (
        <li key={indice} className="amigos__renglon">
          <span className="esqueleto__bloque amigos__esqueleto-avatar" />
          <span className="esqueleto__bloque amigos__esqueleto-nombre" />
        </li>
      ))}
    </ul>
  );
}

export function ErrorDeLista({ alReintentar }: { alReintentar: () => void }) {
  return (
    <div className="aviso-error amigos__error" role="alert">
      <span>{MENSAJES_AMIGOS.errorAlCargar}</span>
      <button type="button" className="boton-secundario" onClick={alReintentar}>
        Reintentar
      </button>
    </div>
  );
}

interface PropsVerMas {
  texto: string;
  cargando: boolean;
  huboError: boolean;
  alPresionar: () => void;
}

/** Botón "Ver más" al pie de una lista, con el aviso si la página siguiente no se pudo cargar. */
export function PieVerMas({ texto, cargando, huboError, alPresionar }: PropsVerMas) {
  return (
    <div className="amigos__pie">
      {huboError && (
        <p className="aviso-error" role="alert">
          {MENSAJES_AMIGOS.errorAlCargar}
        </p>
      )}
      <button type="button" className="boton-suave" onClick={alPresionar} disabled={cargando} aria-busy={cargando}>
        {cargando ? 'Cargando…' : texto}
      </button>
    </div>
  );
}

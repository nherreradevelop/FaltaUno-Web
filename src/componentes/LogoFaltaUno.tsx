interface PropsLogoFaltaUno {
  /** "claro": sobre fondos claros (puntos azules, texto noche). "oscuro": sobre fondos de color (puntos y texto blancos). */
  fondo?: 'claro' | 'oscuro';
  /** Alto de cada punto en px; el texto escala con él. */
  tamano?: number;
}

/**
 * Logo "El lugar vacío": tres jugadores y un cupo punteado, el mismo recurso que marca los lugares libres en la app.
 * Es decorativo junto al nombre: el texto "faltauno" es lo que leen los lectores de pantalla.
 */
export function LogoFaltaUno({ fondo = 'claro', tamano = 12 }: PropsLogoFaltaUno) {
  return (
    <span className={`logo logo--${fondo}`} style={{ fontSize: `${tamano}px` }}>
      <span className="logo__puntos" aria-hidden="true">
        <span className="logo__punto" />
        <span className="logo__punto" />
        <span className="logo__punto" />
        <span className="logo__punto logo__punto--libre" />
      </span>
      <span className="logo__nombre">faltauno</span>
    </span>
  );
}

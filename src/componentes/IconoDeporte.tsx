import type { ReactNode } from 'react';

/**
 * Trazos de cada ícono, en una grilla de 24×24. La clave es la columna `deporte.icono` de la API.
 * Para un deporte nuevo: agregar su clave acá; sin entrada, o con icono NULL en la base, se usa el genérico.
 */
const TRAZOS_POR_CLAVE: Record<string, ReactNode> = {
  surf: (
    <>
      <path d="M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
      <path d="M2 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />
    </>
  ),
  trekking: <path d="M3 20l6-10 4 6 2-3 6 7z" />,
  ciclismo: (
    <>
      <circle cx="6" cy="16" r="3.5" />
      <circle cx="18" cy="16" r="3.5" />
      <path d="M6 16l4-7h5l3 7M10 9l2 7h6" />
    </>
  ),
  basquet: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3v18M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8" />
    </>
  ),
  voley: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M4 9c4 1 6 4 8 8M20 9c-4 1-6 4-8 8M12 3c0 4 0 14 0 18" />
    </>
  ),
  futbol: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8l3.5 2.5-1.3 4.2h-4.4L8.5 10.5z" />
    </>
  ),
  running: (
    <>
      <circle cx="14" cy="4.5" r="2" />
      <path d="M7 21l3-6 3 2 1-4-3-3 1-4 4 3 3 1M10 15l-2 2" />
    </>
  ),
};

/** Ícono genérico (círculo con un punto) para deportes sin icono cargado. */
const TRAZOS_GENERICOS: ReactNode = (
  <>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="2.5" />
  </>
);

/** Ícono decorativo del deporte: el nombre ya va en el texto que lo acompaña. */
export function IconoDeporte({ clave, tamano = 16 }: { clave: string | null | undefined; tamano?: number }) {
  const trazos = (clave && TRAZOS_POR_CLAVE[clave]) || TRAZOS_GENERICOS;
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="icono-deporte"
    >
      {trazos}
    </svg>
  );
}

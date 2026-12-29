/** Íconos de trazo usados en el detalle de actividad. Decorativos: el botón que los contiene lleva el texto o el aria-label. */

const PROPS_SVG = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export function IconoCompartir() {
  return (
    <svg {...PROPS_SVG}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  );
}

export function IconoSilenciar() {
  return (
    <svg {...PROPS_SVG}>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  );
}

export function IconoMasOpciones() {
  return (
    <svg {...PROPS_SVG} fill="currentColor" stroke="none">
      <circle cx="5" cy="12" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="12" r="2" />
    </svg>
  );
}

export function IconoTilde() {
  return (
    <svg {...PROPS_SVG} width={14} height={14} strokeWidth={3}>
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

/** CU40: campana de notificaciones. */
export function IconoNotificaciones() {
  return (
    <svg {...PROPS_SVG} width={22} height={22}>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  );
}

/** CU07: navegación y envío en la conversación. */
export function IconoVolver() {
  return (
    <svg {...PROPS_SVG} width={22} height={22}>
      <path d="M19 12H5m7-7-7 7 7 7" />
    </svg>
  );
}

export function IconoEnviar() {
  return (
    <svg {...PROPS_SVG} width={22} height={22}>
      <path d="m22 2-7 20-4-9L2 9Z" />
      <path d="M22 2 11 13" />
    </svg>
  );
}

/** CU31: quitar a un participante de la actividad (círculo con un menos). */
export function IconoRemover() {
  return (
    <svg {...PROPS_SVG}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h8" />
    </svg>
  );
}

/** Globito de chat: enviar mensaje (CU07). */
export function IconoMensaje() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 20l1.6-4.4A7.5 7.5 0 1 1 20 11.5z" />
    </svg>
  );
}

/** Lápiz: empezar una conversación (CU07). */
export function IconoRedactar() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <path d="M12 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-6" />
      <path d="M9.5 14.5 10 12l8-8 2.5 2.5-8 8z" />
    </svg>
  );
}

export function IconoCerrar() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function IconoBuscar() {
  return (
    <svg {...PROPS_SVG}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}

export function IconoPersona() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  );
}

/** Dos personas: pestaña Participantes del detalle (CU09). */
export function IconoParticipantes() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5c2.1.8 3.5 2.8 3.5 5.5" />
    </svg>
  );
}

/** Billetera: pestaña Gastos del detalle (CU23). */
export function IconoBilletera() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <path d="M18.5 7.5v-2A1.5 1.5 0 0 0 17 4H5.5a2 2 0 0 0 0 4H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 20H5.5a2 2 0 0 1-2-2V6" />
      <path d="M16.3 14h.01" />
    </svg>
  );
}

export function IconoAgregarAmigo() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <circle cx="10" cy="8" r="4" />
      <path d="M3 20c1-3.8 3.8-5.5 7-5.5 1.5 0 2.9.4 4.1 1.1M18 14v6M15 17h6" />
    </svg>
  );
}

export function IconoEliminarAmigo() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <circle cx="10" cy="8" r="4" />
      <path d="M3 20c1-3.8 3.8-5.5 7-5.5 1.5 0 2.9.4 4.1 1.1M15 18h6" />
    </svg>
  );
}

export function IconoCandado() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function IconoAlerta() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5M12 16.3v.1" />
    </svg>
  );
}

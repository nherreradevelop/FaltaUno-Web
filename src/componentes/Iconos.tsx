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

/** Avión de papel compartido por los chats privado y grupal. */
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

/** Clip: un gasto o pago con comprobante (CU23 RN11). */
export function IconoComprobante({ tamano = 18 }: { tamano?: number }) {
  return (
    <svg {...PROPS_SVG} width={tamano} height={tamano}>
      <path d="m20.5 11.5-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.9-8.9a3.7 3.7 0 0 1 5.2 5.2l-8.9 8.9a1.8 1.8 0 0 1-2.6-2.6l8-8" />
    </svg>
  );
}

/** Dos flechas: plata que pasó de una persona a otra (CU26). */
export function IconoPago() {
  return (
    <svg {...PROPS_SVG}>
      <path d="M4 8h15m0 0-3.5-3.5M19 8l-3.5 3.5M20 16H5m0 0 3.5-3.5M5 16l3.5 3.5" />
    </svg>
  );
}

/** Se volvieron a dividir los gastos (CU34 RN6). */
export function IconoRecalculo() {
  return (
    <svg {...PROPS_SVG}>
      <path d="M20 11a8 8 0 0 0-14.3-4L4 9m0-5v5h5M4 13a8 8 0 0 0 14.3 4L20 15m0 5v-5h-5" />
    </svg>
  );
}

export function IconoMas() {
  return (
    <svg {...PROPS_SVG}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconoCalendario() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M4 10h16M8 3v4M16 3v4" />
    </svg>
  );
}

/** Información: pestaña Detalle de la actividad (CU09). */
export function IconoInformacion() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6h.01" />
    </svg>
  );
}

/** Billetera: pestaña Gastos de la actividad (CU34). */
export function IconoBilletera() {
  return (
    <svg {...PROPS_SVG} width={20} height={20}>
      <path d="M18.5 7.5v-2A1.5 1.5 0 0 0 17 4H5.5a2 2 0 0 0 0 4H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 20H5.5a2 2 0 0 1-2-2V6" />
      <path d="M16.3 14h.01" />
    </svg>
  );
}

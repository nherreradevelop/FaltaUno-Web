import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { cambiarSilencio, obtenerDetalleDeActividad } from '../api/actividades';
import { cambiarSilencioConVerificacion, MENSAJES_SILENCIO, type ResultadoDelSilencio } from '../comun/silencioDeActividad';
import { IconoSilenciar } from './Iconos';

/** Aviso que se muestra arriba del detalle con el resultado del cambio. */
export type AvisoDeSilencio = { tipo: 'exito' | 'error'; mensaje: string };

/** listo: se ofrece la acción. guardando: esperando a la API. sinConfirmar: ER2, no se sabe qué quedó guardado. */
type EstadoDelCambio = 'listo' | 'guardando' | 'sinConfirmar';

export interface SilencioDeActividad {
  /** La preferencia confirmada por la API; null si el usuario no participa. */
  silenciada: boolean | null;
  estadoDelCambio: EstadoDelCambio;
  aviso: AvisoDeSilencio | null;
  cambiar: () => void;
}

/**
 * CU20: estado de "Silenciar actividad" / "Reactivar notificaciones" en el detalle.
 * Parte del valor que trajo el detalle (FP paso 2) y solo lo cambia con lo que confirma la API (ER2).
 */
export function useSilencioDeActividad(actividadId: string, silenciadaDelDetalle: boolean | null): SilencioDeActividad {
  const navegar = useNavigate();
  const [silenciada, setSilenciada] = useState(silenciadaDelDetalle);
  const [estadoDelCambio, setEstadoDelCambio] = useState<EstadoDelCambio>('listo');
  const [aviso, setAviso] = useState<AvisoDeSilencio | null>(null);
  /** ER2: lo que el usuario pidió y no se pudo confirmar; "Reintentar" vuelve a pedir lo mismo. */
  const pedidaSinConfirmar = useRef<boolean | null>(null);
  /** Si el usuario sale de la pantalla antes de la respuesta, no se actualiza nada. */
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  // Al recargar el detalle (por ejemplo, después de unirse) se toma el valor guardado
  useEffect(() => {
    setSilenciada(silenciadaDelDetalle);
  }, [silenciadaDelDetalle]);

  const aplicarResultado = useCallback(
    (resultado: ResultadoDelSilencio, pedida: boolean) => {
      pedidaSinConfirmar.current = null;
      setEstadoDelCambio('listo');
      switch (resultado.tipo) {
        case 'confirmado':
          setSilenciada(resultado.silenciada);
          setAviso({
            tipo: 'exito',
            mensaje: resultado.silenciada ? MENSAJES_SILENCIO.silenciada : MENSAJES_SILENCIO.reactivada,
          });
          return;
        case 'noAplicado':
          setSilenciada(resultado.silenciada);
          setAviso({ tipo: 'error', mensaje: MENSAJES_SILENCIO.sinConfirmar });
          return;
        case 'sinConfirmar':
          pedidaSinConfirmar.current = pedida;
          setEstadoDelCambio('sinConfirmar');
          setAviso({ tipo: 'error', mensaje: MENSAJES_SILENCIO.sinConfirmar });
          return;
        case 'rechazado':
          setAviso({ tipo: 'error', mensaje: resultado.mensaje });
          return;
        case 'noDisponible':
          // E2: se informa y se vuelve a la lista de actividades, igual que el detalle (CU09 E2)
          navegar('/', { replace: true, state: { aviso: resultado.mensaje } });
          return;
        case 'sesionVencida':
          // E1: el cliente HTTP cerró la sesión; RutaPrivada muestra el inicio de sesión
          return;
      }
    },
    [navegar],
  );

  const cambiar = useCallback(() => {
    if (silenciada === null || estadoDelCambio === 'guardando') return;
    const pedida = pedidaSinConfirmar.current ?? !silenciada;
    setEstadoDelCambio('guardando');
    setAviso(null);
    void cambiarSilencioConVerificacion(pedida, {
      guardar: (valor) => cambiarSilencio(actividadId, valor),
      consultarGuardada: async () => (await obtenerDetalleDeActividad(actividadId)).silenciada,
    }).then((resultado) => {
      if (montado.current) aplicarResultado(resultado, pedida);
    });
  }, [actividadId, silenciada, estadoDelCambio, aplicarResultado]);

  return { silenciada, estadoDelCambio, aviso, cambiar };
}

/**
 * Texto visible y etiqueta completa según el estado. El visible es corto, igual que en mobile, porque el botón
 * comparte el ancho con las demás acciones rápidas; la etiqueta completa va en aria-label y en el tooltip.
 * Mientras guarda conserva el texto (el indicador reemplaza a la campana), así el botón no cambia de tamaño.
 */
function textosDelBoton({ silenciada, estadoDelCambio }: SilencioDeActividad): { texto: string; etiqueta: string } {
  // ER2: mientras no se sepa el resultado no se afirma ningún estado
  if (estadoDelCambio === 'sinConfirmar') return { texto: 'Reintentar', etiqueta: 'Reintentar el cambio de notificaciones' };
  if (silenciada) return { texto: 'Reactivar', etiqueta: 'Reactivar notificaciones' };
  return { texto: 'Silenciar', etiqueta: 'Silenciar actividad' };
}

/** CU20 FP paso 3 y A1 paso 1: botón secundario entre las acciones del detalle. */
export function BotonDeSilencio({ silencio }: { silencio: SilencioDeActividad }) {
  const guardando = silencio.estadoDelCambio === 'guardando';
  const { texto, etiqueta } = textosDelBoton(silencio);
  const etiquetaAccesible = guardando ? 'Guardando el cambio de notificaciones' : etiqueta;
  return (
    <button
      type="button"
      className="boton-secundario boton-con-icono"
      onClick={silencio.cambiar}
      disabled={guardando}
      aria-busy={guardando}
      aria-label={etiquetaAccesible}
      title={etiquetaAccesible}
    >
      {guardando ? <span className="indicador-giratorio" aria-hidden="true" /> : <IconoSilenciar />}
      {texto}
    </button>
  );
}

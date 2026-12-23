import { useEffect, useState } from 'react';
import { contarChatsSinLeer } from '../api/mensajeria';
import { suscribirMensajeria } from '../comun/actualizacionesMensajeria';

/** CU39: contador confirmado por la API; una falla conserva el último valor. */
export function useIndicadorMensajeria(usuarioId: string | undefined, token: string | null): number {
  const [cantidad, setCantidad] = useState(0);
  useEffect(() => {
    if (!usuarioId || !token) {
      setCantidad(0);
      return;
    }
    let vigente = true;
    let version = 0;
    const refrescar = () => {
      const actual = ++version;
      void contarChatsSinLeer()
        .then((respuesta) => {
          if (vigente && actual === version) setCantidad(respuesta.cantidad);
        })
        .catch(() => undefined);
    };
    refrescar();
    const desuscribir = suscribirMensajeria(usuarioId, refrescar);
    return () => {
      vigente = false;
      desuscribir();
    };
  }, [usuarioId, token]);
  return cantidad;
}

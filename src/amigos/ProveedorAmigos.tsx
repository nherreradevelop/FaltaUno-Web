import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { contarSolicitudesRecibidas } from '../api/amigos';
import { suscribirActualizacionDeAmigos } from '../comun/actualizacionesAmigos';

const SolicitudesContexto = createContext<number>(0);

/**
 * CU06 RN9: cantidad de solicitudes de amistad recibidas pendientes. La piden una sola vez el encabezado y la
 * pantalla Amigos (sin llamadas duplicadas) y se vuelve a pedir con cada aviso de actualizacionesAmigos.
 */
export function ProveedorAmigos({ children }: { children: ReactNode }) {
  const [recibidasPendientes, setRecibidasPendientes] = useState(0);

  useEffect(() => {
    let vigente = true;
    // CU39 ER1: si falla, se conserva el último valor y se vuelve a consultar con el próximo aviso
    function refrescar() {
      contarSolicitudesRecibidas()
        .then((cantidad) => {
          if (vigente) setRecibidasPendientes(cantidad);
        })
        .catch(() => undefined);
    }
    refrescar();
    const desuscribir = suscribirActualizacionDeAmigos(refrescar);
    return () => {
      vigente = false;
      desuscribir();
    };
  }, []);

  return <SolicitudesContexto.Provider value={recibidasPendientes}>{children}</SolicitudesContexto.Provider>;
}

export function useSolicitudesRecibidas(): number {
  return useContext(SolicitudesContexto);
}

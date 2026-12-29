import { useEffect } from 'react';
import { suscribirActualizacionFinanciera } from '../comun/actualizacionesFinancieras';
import { useSesion } from '../sesion/SesionContexto';

/** CU23–CU26 y CU34: vuelve a pedir los datos cuando alguien cambia un gasto o pago, sin tocar los formularios abiertos. */
export function useActualizacionFinanciera(actividadId: string, recargar: () => Promise<void>, habilitado = true) {
  const { sesion } = useSesion();
  const usuarioId = sesion?.usuario.id;
  useEffect(() => {
    if (!usuarioId || !habilitado) return;
    return suscribirActualizacionFinanciera(usuarioId, actividadId, recargar);
  }, [usuarioId, actividadId, recargar, habilitado]);
}

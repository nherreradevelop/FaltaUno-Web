import { useEffect, useState } from 'react';
import { obtenerParteEstimada } from '../api/finanzas';

/** CU11 RN17: cuánto le tocaría pagar a quien se une. null si no se sabe: es un dato de ayuda, no impide unirse. */
export function useParteEstimada(actividadId: string, invitados: number, habilitado: boolean): number | null {
  const [monto, setMonto] = useState<number | null>(null);
  useEffect(() => {
    if (!habilitado) return;
    let vigente = true;
    obtenerParteEstimada(actividadId, invitados)
      .then((respuesta) => {
        if (vigente) setMonto(respuesta.montoCentesimos);
      })
      .catch(() => {
        if (vigente) setMonto(null);
      });
    return () => {
      vigente = false;
    };
  }, [actividadId, invitados, habilitado]);
  return monto;
}

import { ErrorApi, pedir } from './cliente';
import type { EstadoVigente, ResultadoDeMisActividades } from './tipos';
import { esResultadoDeMisActividades, MENSAJE_FALLA_MIS_ACTIVIDADES } from '../comun/misActividades';

/** CU14 FP: la API determina la pertenencia desde la sesión, sin un usuarioId enviado por el cliente. */
export async function obtenerMisActividades(pagina: number, estado: EstadoVigente): Promise<ResultadoDeMisActividades> {
  const respuesta = await pedir<unknown>(`/api/actividades/mias?pagina=${pagina}&estado=${estado}`);
  if (!esResultadoDeMisActividades(respuesta, pagina, estado)) {
    throw new ErrorApi(0, 'RESPUESTA_INVALIDA', MENSAJE_FALLA_MIS_ACTIVIDADES);
  }
  return respuesta;
}

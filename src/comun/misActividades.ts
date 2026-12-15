import type { ActividadPropia, EstadoVigente, ResultadoDeMisActividades } from '../api/tipos';

export const MENSAJE_FALLA_MIS_ACTIVIDADES = 'No pudimos cargar tus actividades. Probá de nuevo.';
export const MENSAJE_SIN_PROXIMAS = 'Todavía no te uniste a ninguna actividad programada.';
export const MENSAJE_SIN_INICIADAS = 'Todavía no participás en ninguna actividad iniciada.';

function esFecha(valor: unknown): valor is string {
  return typeof valor === 'string' && !Number.isNaN(Date.parse(valor));
}

function esEntero(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isInteger(valor);
}

function esActividadPropia(valor: unknown, estado: EstadoVigente): valor is ActividadPropia {
  const actividad = valor as Partial<ActividadPropia> | null;
  if (!actividad || actividad.estado !== estado) return false;
  const plazoValido =
    actividad.estado === 'iniciada' ? esFecha(actividad.fechaLimiteGastos) : actividad.fechaLimiteGastos === null;
  return (
    typeof actividad.id === 'string' &&
    typeof actividad.nombre === 'string' &&
    typeof actividad.deporte?.id === 'number' &&
    typeof actividad.deporte.nombre === 'string' &&
    esFecha(actividad.fechaHoraInicio) &&
    plazoValido &&
    typeof actividad.departamento === 'string' &&
    typeof actividad.esOrganizador === 'boolean' &&
    esEntero(actividad.cupoMaximo) &&
    esEntero(actividad.cuposOcupados) &&
    esEntero(actividad.cuposLibres)
  );
}

/** CU14 ER1: una respuesta incompleta, de otra página o de otro estado no se interpreta como lista vacía. */
export function esResultadoDeMisActividades(
  valor: unknown,
  pagina: number,
  estado: EstadoVigente,
): valor is ResultadoDeMisActividades {
  const resultado = valor as Partial<ResultadoDeMisActividades> | null;
  return (
    Array.isArray(resultado?.actividades) &&
    resultado.actividades.length <= 10 &&
    resultado.actividades.every((actividad) => esActividadPropia(actividad, estado)) &&
    new Set(resultado.actividades.map((actividad) => actividad.id)).size === resultado.actividades.length &&
    resultado.pagina === pagina &&
    typeof resultado.hayMas === 'boolean'
  );
}

/** Conserva lo cargado y actualiza por ID si cambió el listado entre páginas. */
export function unirMisActividades(anteriores: ActividadPropia[], nuevas: ActividadPropia[]): ActividadPropia[] {
  const porId = new Map(anteriores.map((actividad) => [actividad.id, actividad]));
  for (const actividad of nuevas) porId.set(actividad.id, actividad);
  return [...porId.values()];
}

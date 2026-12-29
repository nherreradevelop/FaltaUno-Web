import { ErrorApi, pedir } from './cliente';
import { esDetalleDeActividad } from './validarDetalleActividad';
import type {
  ActividadEncontrada,
  DetalleActividad,
  FiltrosDeBusqueda,
  GrupoDeActividades,
  NivelActividad,
  OrganizadorEncontrado,
  PaginaDeParticipantes,
  ResultadoDeBusqueda,
  UbicacionDelUsuario,
} from './tipos';

/** Con una sola letra coincidiría casi todo: la API pide al menos dos (igual que acá). */
export const LARGO_MINIMO_DE_BUSQUEDA = 2;

/** CU08 ER4: la respuesta llegó, pero no tiene la forma esperada. */
const MENSAJE_RESPUESTA_INVALIDA = 'Ocurrió un error al cargar las actividades. Probá de nuevo más tarde.';

/** Arma el query string: los filtros con varios valores van separados por coma y los vacíos no se envían. */
function aParametrosDeBusqueda(
  filtros: FiltrosDeBusqueda,
  pagina: number,
  ubicacion: UbicacionDelUsuario | null,
): URLSearchParams {
  const parametros = new URLSearchParams();
  if (filtros.deportes.length > 0) parametros.set('deportes', filtros.deportes.join(','));
  if (filtros.departamentos.length > 0) parametros.set('departamentos', filtros.departamentos.join(','));
  if (filtros.niveles.length > 0) parametros.set('niveles', filtros.niveles.join(','));
  if (filtros.franjas.length > 0) parametros.set('franjas', filtros.franjas.join(','));
  if (filtros.desde) parametros.set('desde', filtros.desde);
  if (filtros.hasta) parametros.set('hasta', filtros.hasta);
  if (filtros.cupoMaximo !== null) parametros.set('cupoMaximo', String(filtros.cupoMaximo));
  const texto = filtros.texto?.trim() ?? '';
  if (texto.length >= LARGO_MINIMO_DE_BUSQUEDA) parametros.set('texto', texto);
  if (filtros.orden) parametros.set('orden', filtros.orden);
  // RN1: la ubicación solo se usa para ordenar por cercanía; sin permiso, se ordena solo por fecha
  if (ubicacion) {
    parametros.set('lat', String(ubicacion.lat));
    parametros.set('lng', String(ubicacion.lng));
  }
  parametros.set('pagina', String(pagina));
  return parametros;
}

function esOrganizadorValido(valor: unknown): boolean {
  if (valor === null) {
    return true; // el organizador cerró su cuenta
  }
  const organizador = valor as Partial<OrganizadorEncontrado> | undefined;
  const valoracion = organizador?.valoracionPromedio;
  return (
    typeof organizador?.id === 'string' &&
    typeof organizador.nombre === 'string' &&
    (valoracion === null || typeof valoracion === 'number')
  );
}

function esActividadEncontrada(valor: unknown): valor is ActividadEncontrada {
  const actividad = valor as Partial<ActividadEncontrada> | null;
  return (
    typeof actividad?.id === 'string' &&
    typeof actividad.nombre === 'string' &&
    typeof actividad.deporte?.nombre === 'string' &&
    typeof actividad.fechaHoraInicio === 'string' &&
    !Number.isNaN(Date.parse(actividad.fechaHoraInicio)) &&
    typeof actividad.departamento === 'string' &&
    typeof actividad.nivel === 'string' &&
    typeof actividad.cuposLibres === 'number' &&
    typeof actividad.tieneVehiculo === 'boolean' &&
    typeof actividad.requiereVehiculo === 'boolean' &&
    esOrganizadorValido(actividad.organizador) &&
    typeof actividad.esOrganizador === 'boolean'
  );
}

/** CU08 ER4: valida la forma de la respuesta antes de mostrarla. */
function validarResultado(valor: unknown, requiereAvisoDeHoy: boolean): ResultadoDeBusqueda {
  const resultado = valor as Partial<ResultadoDeBusqueda> | null;
  const esValido =
    Array.isArray(resultado?.actividades) &&
    resultado.actividades.every(esActividadEncontrada) &&
    typeof resultado.pagina === 'number' &&
    typeof resultado.hayMas === 'boolean' &&
    (!requiereAvisoDeHoy || typeof resultado.hayIniciadasHoy === 'boolean');
  if (!esValido) {
    throw new ErrorApi(0, 'RESPUESTA_INVALIDA', MENSAJE_RESPUESTA_INVALIDA);
  }
  return resultado as ResultadoDeBusqueda;
}

/** CU08 FP y A1 a A6: actividades disponibles, de a 10. */
export async function buscarActividades(
  filtros: FiltrosDeBusqueda,
  pagina: number,
  ubicacion: UbicacionDelUsuario | null,
  grupo?: GrupoDeActividades,
): Promise<ResultadoDeBusqueda> {
  const parametros = aParametrosDeBusqueda(filtros, pagina, ubicacion);
  if (grupo) parametros.set('grupo', grupo);
  const respuesta = await pedir<unknown>(`/api/actividades?${parametros.toString()}`);
  return validarResultado(respuesta, grupo === 'otras');
}

/** CU08 A5: opciones del filtro de departamento. */
export function listarDepartamentos(): Promise<string[]> {
  return pedir<string[]>('/api/actividades/departamentos');
}

/** CU09 FP. */
export async function obtenerDetalleDeActividad(actividadId: string): Promise<DetalleActividad> {
  const respuesta = await pedir<unknown>(`/api/actividades/${encodeURIComponent(actividadId)}`);
  if (!esDetalleDeActividad(respuesta)) {
    throw new ErrorApi(0, 'RESPUESTA_INVALIDA', 'No fue posible cargar el detalle de la actividad. Probá de nuevo más tarde.');
  }
  return respuesta;
}

/** CU09 A1: participantes de a 20. */
export function obtenerParticipantes(actividadId: string, pagina: number): Promise<PaginaDeParticipantes> {
  return pedir<PaginaDeParticipantes>(`/api/actividades/${encodeURIComponent(actividadId)}/participantes?pagina=${pagina}`);
}

// --- CU10 – Crear actividad ---

export interface Coordenadas {
  lat: number;
  lng: number;
}
export interface UbicacionResuelta extends Coordenadas {
  direccion: string;
  departamento: string;
}

// NivelActividad es el mismo tipo que usan la búsqueda (CU08) y el detalle (CU09)
export type { NivelActividad };
export interface LugarActividad {
  placeId: string | null;
  tipo?: 'pin';
  descripcion: string;
  lat?: number;
  lng?: number;
  provisional?: boolean;
}
export interface OpcionesActividad {
  deportes: { id: number; nombre: string }[];
  niveles: NivelActividad[];
  maximoParticipantes: number;
  mapasDisponibles: boolean;
  destinoPorDefecto: LugarActividad & Coordenadas;
  pronostico: { disponible: false; mensaje: string };
}
export interface DatosCrearActividad {
  nombre: string;
  descripcion: string;
  deporteId: number;
  fechaHoraInicio: string;
  cupoMaximo: number;
  nivel: NivelActividad;
  origenPlaceId: string | null;
  destinoPlaceId: string | null;
  origenCoordenadas?: Coordenadas;
  destinoCoordenadas?: Coordenadas;
  tieneVehiculo: boolean;
  lugaresVehiculo: number | null;
  requiereVehiculo: boolean;
  invitados: string[];
  costoEstimadoCentavos: number | null;
  comprobanteObligatorio: boolean;
}
export interface ActividadCreada {
  id: string;
  nombre: string;
  estado: 'programada';
  cantidadParticipantes: number;
  cuposDisponibles: number;
  costoEstimadoCentavos: number | null;
  costoPorPersonaCentavos: number | null;
  destinoProvisional: boolean;
}

/** CU10: catálogo y configuración del mismo servidor para web/mobile. */
export function opcionesActividad(): Promise<OpcionesActividad> {
  return pedir('/api/actividades/opciones');
}
/** El token de búsqueda agrupa las predicciones; nunca es una credencial de acceso. */
export function buscarUbicaciones(texto: string, sesion: string): Promise<LugarActividad[]> {
  return pedir(`/api/actividades/ubicaciones?${new URLSearchParams({ texto, sesion }).toString()}`);
}
/** Valida un pin por geocodificación inversa sin sustituir sus coordenadas. */
export function resolverPunto(punto: Coordenadas): Promise<UbicacionResuelta> {
  return pedir('/api/actividades/ubicaciones/punto?' + new URLSearchParams({ lat: String(punto.lat), lng: String(punto.lng) }));
}
/** Consulta solo al abrir el mapa sobre un lugar ya seleccionado. */
export function detalleUbicacion(placeId: string): Promise<UbicacionResuelta> {
  return pedir('/api/actividades/ubicaciones/detalle?' + new URLSearchParams({ placeId }));
}
/** Reusar la misma clave si se perdió la confirmación de este intento. */
export function crearActividad(datos: DatosCrearActividad, clave: string): Promise<ActividadCreada> {
  return pedir('/api/actividades', { metodo: 'POST', cuerpo: datos, claveIdempotencia: clave });
}

// --- CU11 – Unirse a una actividad ---

/** CU11 FP pasos 5 y 6. El punto de partida es opcional: un lugar (placeId) o un pin (coordenadas), no ambos. */
export interface DatosUnirseActividad {
  tieneVehiculo: boolean;
  lugaresVehiculo: number | null;
  puntoPartidaPlaceId: string | null;
  puntoPartidaCoordenadas?: Coordenadas;
  invitados: string[];
}

/** CU11 FP paso 8: cupos de la actividad después de unirse. */
export interface Incorporacion {
  actividadId: string;
  cupoMaximo: number;
  cuposOcupados: number;
  cuposLibres: number;
}

/** CU11 FP paso 7: el usuario de la sesión se une a la actividad. */
export function unirseAActividad(actividadId: string, datos: DatosUnirseActividad): Promise<Incorporacion> {
  return pedir<Incorporacion>(`/api/actividades/${encodeURIComponent(actividadId)}/participantes`, {
    metodo: 'POST',
    cuerpo: datos,
  });
}

/** CU20 FP paso 7 y A1 paso 4: la preferencia que guardó la API. */
export interface Silencio {
  silenciada: boolean;
}

/** CU20 FP (silenciada: true) y A1 (false). Fija el valor, así que reintentar no lo alterna (RN7, RNF-10). */
export function cambiarSilencio(actividadId: string, silenciada: boolean): Promise<Silencio> {
  return pedir<Silencio>(`/api/actividades/${encodeURIComponent(actividadId)}/silencio`, {
    metodo: 'PUT',
    cuerpo: { silenciada },
  });
}

/** CU31 paso 9: cupos de la actividad después de la remoción. */
export interface Remocion {
  actividadId: string;
  cupoMaximo: number;
  cuposOcupados: number;
  cuposLibres: number;
}

/** CU31 pasos 4 a 6: el organizador quita a un participante y a sus invitados externos, con un motivo opcional. */
export function removerParticipante(actividadId: string, usuarioId: string, motivo: string | null): Promise<Remocion> {
  return pedir<Remocion>(`/api/actividades/${encodeURIComponent(actividadId)}/participantes/${encodeURIComponent(usuarioId)}`, {
    metodo: 'DELETE',
    cuerpo: { motivo },
  });
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { obtenerAmigos, obtenerSolicitudesEnviadas, obtenerSolicitudesRecibidas, type UsuarioDeLaLista } from '../api/amigos';
import { refrescarAmigos, suscribirActualizacionDeAmigos } from '../comun/actualizacionesAmigos';
import { agregarPagina, clasificarErrorDeAmistad, quitarDeLaLista, type PestanaDeAmigos } from '../paginas/mensajesAmigos';

/** Un renglón de cualquiera de las tres listas: el otro usuario y, en las solicitudes, su id. */
export interface ElementoDeAmigos {
  clave: string;
  usuario: UsuarioDeLaLista;
  solicitudId: string | null;
  /** ISO 8601: desde cuándo son amigos o cuándo se envió la solicitud. */
  fecha: string;
}

export type EstadoDeLista =
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | {
      tipo: 'listo';
      elementos: ElementoDeAmigos[];
      pagina: number;
      hayMas: boolean;
      cargandoMas: boolean;
      errorAlVerMas: boolean;
    };

export type AvisoDeAmigos = { tipo: 'exito' | 'error'; mensaje: string } | null;

export type OperarSobreAmigo = (
  elemento: ElementoDeAmigos,
  operacion: () => Promise<unknown>,
  mensajeDeExito: string,
) => Promise<void>;

/** Pide una página de la lista y la convierte en renglones. */
async function pedirPagina(lista: PestanaDeAmigos, pagina: number) {
  if (lista === 'amigos') {
    const respuesta = await obtenerAmigos(pagina);
    const elementos = respuesta.amigos.map((amigo) => ({
      clave: amigo.usuario.id,
      usuario: amigo.usuario,
      solicitudId: null,
      fecha: amigo.amigosDesde,
    }));
    return { elementos, hayMas: respuesta.hayMas };
  }
  const respuesta = lista === 'recibidas' ? await obtenerSolicitudesRecibidas(pagina) : await obtenerSolicitudesEnviadas(pagina);
  const elementos = respuesta.solicitudes.map((solicitud) => ({
    clave: solicitud.id,
    usuario: solicitud.usuario,
    solicitudId: solicitud.id,
    fecha: solicitud.fechaSolicitud,
  }));
  return { elementos, hayMas: respuesta.hayMas };
}

/** Pide desde la primera página hasta la indicada: al refrescar, no se pierde lo que ya se había cargado con "Ver más". */
async function pedirHasta(lista: PestanaDeAmigos, ultimaPagina: number) {
  let elementos: ElementoDeAmigos[] = [];
  let hayMas = true;
  let pagina = 0;
  while (hayMas && pagina < ultimaPagina) {
    pagina += 1;
    const respuesta = await pedirPagina(lista, pagina);
    elementos = agregarPagina(elementos, respuesta.elementos, (elemento) => elemento.clave);
    hayMas = respuesta.hayMas;
  }
  return { elementos, hayMas, pagina };
}

/** CU06: una de las tres listas (amigos, recibidas o enviadas), con su paginado, su refresco en vivo y sus operaciones. */
export function useListaDeAmigos(lista: PestanaDeAmigos, alAvisar: (aviso: AvisoDeAmigos) => void) {
  const [estado, setEstado] = useState<EstadoDeLista>({ tipo: 'cargando' });
  /** Renglón con una operación en curso: los botones quedan deshabilitados (RNF-10). */
  const [ocupado, setOcupado] = useState<string | null>(null);
  const paginasCargadas = useRef(1);
  /** Cambia con cada recarga y al desmontar: una respuesta de un pedido anterior no pisa a la nueva. */
  const version = useRef(0);

  const cargar = useCallback(async () => {
    const actual = ++version.current;
    try {
      const { elementos, hayMas, pagina } = await pedirHasta(lista, paginasCargadas.current);
      if (actual !== version.current) return;
      paginasCargadas.current = pagina;
      setEstado({ tipo: 'listo', elementos, pagina, hayMas, cargandoMas: false, errorAlVerMas: false });
    } catch {
      if (actual !== version.current) return;
      // Si ya había una lista, se conserva: el error de un refresco en segundo plano no la borra
      setEstado((anterior) => (anterior.tipo === 'listo' ? { ...anterior, cargandoMas: false } : { tipo: 'error' }));
    }
  }, [lista]);

  useEffect(() => {
    void cargar();
    // A1 paso 7: cuando otro usuario acepta, envía, cancela o elimina, la lista se actualiza sola
    const desuscribir = suscribirActualizacionDeAmigos(() => void cargar());
    return () => {
      version.current += 1;
      desuscribir();
    };
  }, [cargar]);

  function reintentar() {
    setEstado({ tipo: 'cargando' });
    void cargar();
  }

  async function verMas() {
    if (estado.tipo !== 'listo' || !estado.hayMas || estado.cargandoMas) return;
    const actual = version.current;
    setEstado({ ...estado, cargandoMas: true, errorAlVerMas: false });
    try {
      const siguiente = await pedirPagina(lista, estado.pagina + 1);
      if (actual !== version.current) return;
      paginasCargadas.current = estado.pagina + 1;
      setEstado((anterior) =>
        anterior.tipo === 'listo'
          ? {
              tipo: 'listo',
              elementos: agregarPagina(anterior.elementos, siguiente.elementos, (elemento) => elemento.clave),
              pagina: anterior.pagina + 1,
              hayMas: siguiente.hayMas,
              cargandoMas: false,
              errorAlVerMas: false,
            }
          : anterior,
      );
    } catch {
      if (actual !== version.current) return;
      setEstado((anterior) => (anterior.tipo === 'listo' ? { ...anterior, cargandoMas: false, errorAlVerMas: true } : anterior));
    }
  }

  /** Ejecuta una operación sobre un renglón y, si sale bien, lo saca de la lista sin esperar a la recarga. */
  const operar: OperarSobreAmigo = async (elemento, operacion, mensajeDeExito) => {
    setOcupado(elemento.clave);
    alAvisar(null);
    try {
      await operacion();
      setEstado((anterior) =>
        anterior.tipo === 'listo'
          ? { ...anterior, elementos: quitarDeLaLista(anterior.elementos, (otro) => otro.clave === elemento.clave) }
          : anterior,
      );
      alAvisar({ tipo: 'exito', mensaje: mensajeDeExito });
      refrescarAmigos(); // actualiza el indicador de "Amigos" y las otras listas
    } catch (error) {
      const { mensaje, recargar } = clasificarErrorDeAmistad(error);
      alAvisar({ tipo: 'error', mensaje });
      if (recargar) void cargar();
    } finally {
      setOcupado(null);
    }
  };

  return { estado, ocupado, reintentar, verMas, operar };
}

export type ListaDeAmigos = ReturnType<typeof useListaDeAmigos>;

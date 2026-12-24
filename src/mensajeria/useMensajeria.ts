import { useCallback, useEffect, useRef, useState } from 'react';
import {
  abrirConversacion,
  enviarMensaje,
  leerConversacion,
  listarConversaciones,
  obtenerMensajes,
  unirMensajes,
  type ConversacionChat,
  type MensajeChat,
} from '../api/mensajeria';
import { refrescarMensajeria, suscribirMensajeria } from '../comun/actualizacionesMensajeria';
import { useSesion } from '../sesion/SesionContexto';
import { nuevoIdEnvio } from './nuevoIdEnvio';
import { guardarBorrador, obtenerBorrador } from './borradores';
import { clasificarFalloDeEnvio, type FalloDeEnvio } from './presentacion';

const mensajeError = (error: unknown) => (error instanceof Error ? error.message : 'No pudimos cargar los mensajes. Reintentá.');

/** CU07 A1: listado paginado. Las consultas antiguas no pueden pisar una actualización posterior. */
export function useConversaciones() {
  const { sesion } = useSesion();
  const usuarioId = sesion?.usuario.id ?? '';
  const [conversaciones, setConversaciones] = useState<ConversacionChat[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const solicitud = useRef(0);
  const vigente = useRef(false);
  const cargar = useCallback(async (pagina?: string | null) => {
    const actual = ++solicitud.current;
    setCargando(true);
    try {
      const resultado = await listarConversaciones(pagina);
      if (!vigente.current || actual !== solicitud.current) return;
      setConversaciones((anteriores) => {
        const mezcla = pagina ? [...anteriores, ...resultado.conversaciones] : resultado.conversaciones;
        return [...new Map(mezcla.map((chat) => [chat.id, chat])).values()];
      });
      setCursor(resultado.cursor);
      setError(null);
    } catch (fallo) {
      if (vigente.current && actual === solicitud.current) setError(mensajeError(fallo));
    } finally {
      if (vigente.current && actual === solicitud.current) setCargando(false);
    }
  }, []);
  useEffect(() => {
    vigente.current = true;
    void cargar();
    const desuscribir = suscribirMensajeria(usuarioId, () => void cargar());
    return () => {
      vigente.current = false;
      desuscribir();
    };
  }, [usuarioId, cargar]);
  return {
    conversaciones,
    cargando,
    error,
    hayMas: cursor !== null,
    reintentar: () => void cargar(),
    verMas: () => {
      if (!cargando && cursor) void cargar(cursor);
    },
  };
}

/** CU07: historial, recuperación completa tras desconexión, borrador y reintentos sin duplicar el envío. */
export function useConversacion(id?: string, destinatarioId?: string) {
  const { sesion } = useSesion();
  const usuarioId = sesion?.usuario.id ?? '';
  const claveBorrador = `${sesion?.token}:${id ?? destinatarioId}`;
  const [chat, setChat] = useState<ConversacionChat | null>(null);
  const [mensajes, setMensajes] = useState<MensajeChat[]>([]);
  const [texto, setTexto] = useState(() => obtenerBorrador(claveBorrador).texto);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Aparte del error de carga: el texto se conserva y se reintenta el mismo envío (ER1, RNF-10). */
  const [falloDeEnvio, setFalloDeEnvio] = useState<FalloDeEnvio | null>(null);
  const [antesDe, setAntesDe] = useState<number | null>(null);
  const datos = useRef({ chat: null as ConversacionChat | null, mensajes: [] as MensajeChat[] });
  const vigente = useRef(false);
  const pendiente = useRef<{ contenido: string; id: string } | null>(obtenerBorrador(claveBorrador).pendiente);
  const envioActivo = useRef(false);
  const lectura = useRef(0);
  const leyendo = useRef(false);
  const cargandoRef = useRef(false);
  const repetir = useRef(false);
  const lecturaPendiente = useRef(0);
  const sincronizadoHasta = useRef<number | undefined>(undefined);

  useEffect(() => {
    guardarBorrador(claveBorrador, { texto, pendiente: pendiente.current });
  }, [claveBorrador, texto]);

  const cargar = useCallback(
    async (anterior?: number) => {
      if (cargandoRef.current) {
        repetir.current = true;
        return;
      }
      cargandoRef.current = true;
      setCargando(true);
      try {
        let cabecera = datos.current.chat;
        let primeraPagina;
        if (!cabecera || (!cabecera.id && destinatarioId)) {
          if (id) {
            primeraPagina = await obtenerMensajes(id);
            cabecera = primeraPagina.conversacion;
          } else if (destinatarioId) cabecera = await abrirConversacion(destinatarioId);
        }
        if (!vigente.current || !cabecera) return;
        datos.current.chat = cabecera;
        setChat(cabecera);
        if (!cabecera.id) {
          setError(null);
          return;
        }
        // La respuesta de un envío propio puede saltar sobre mensajes entrantes aún no descargados.
        let cursor = anterior === undefined ? sincronizadoHasta.current : undefined;
        let ultimaPagina = false;
        do {
          const pagina =
            primeraPagina ??
            (await obtenerMensajes(
              cabecera.id,
              anterior !== undefined ? { antesDe: anterior } : cursor !== undefined ? { despuesDe: cursor } : {},
            ));
          primeraPagina = undefined;
          if (!vigente.current) return;
          datos.current.chat = pagina.conversacion;
          datos.current.mensajes = unirMensajes(datos.current.mensajes, pagina.mensajes);
          if (anterior === undefined && pagina.mensajes.length) sincronizadoHasta.current = pagina.mensajes.at(-1)!.secuencia;
          setChat(pagina.conversacion);
          setMensajes(datos.current.mensajes);
          if (anterior !== undefined || cursor === undefined) setAntesDe(pagina.antesDe);
          cursor = pagina.despuesDe ?? undefined;
          ultimaPagina = cursor === undefined || anterior !== undefined;
        } while (!ultimaPagina);
        setError(null);
      } catch (fallo) {
        if (vigente.current) setError(mensajeError(fallo));
      } finally {
        cargandoRef.current = false;
        if (vigente.current) {
          setCargando(false);
          if (repetir.current) {
            repetir.current = false;
            void cargar();
          }
        }
      }
    },
    [id, destinatarioId],
  );

  useEffect(() => {
    vigente.current = true;
    datos.current = { chat: null, mensajes: [] };
    lectura.current = 0;
    sincronizadoHasta.current = undefined;
    setChat(null);
    setMensajes([]);
    setTexto(obtenerBorrador(claveBorrador).texto);
    setAntesDe(null);
    pendiente.current = obtenerBorrador(claveBorrador).pendiente;
    void cargar();
    const desuscribir = suscribirMensajeria(usuarioId, () => void cargar());
    return () => {
      vigente.current = false;
      desuscribir();
    };
  }, [usuarioId, cargar, claveBorrador]);

  // La retención se respeta también si la conversación permanece abierta mientras vence un mensaje.
  useEffect(() => {
    if (!mensajes.length) return;
    const vence = Math.min(...mensajes.map((mensaje) => new Date(mensaje.venceEn).getTime()));
    const temporizador = setTimeout(
      () => {
        datos.current.mensajes = unirMensajes(datos.current.mensajes, []);
        setMensajes(datos.current.mensajes);
        refrescarMensajeria(usuarioId);
      },
      Math.min(2147483647, Math.max(0, vence - Date.now())),
    );
    return () => clearTimeout(temporizador);
  }, [mensajes, usuarioId]);

  async function enviar() {
    const actual = datos.current.chat;
    if (envioActivo.current || !actual?.interlocutor.id || actual.soloLectura) return;
    const maximo = actual.maxCaracteres;
    if (!texto.trim() || Array.from(texto).length > maximo) {
      setFalloDeEnvio({ mensaje: `Escribí un mensaje de hasta ${maximo} caracteres.`, sePuedeReintentar: false });
      return;
    }
    if (!pendiente.current || pendiente.current.contenido !== texto) pendiente.current = { contenido: texto, id: nuevoIdEnvio() };
    const envio = pendiente.current;
    guardarBorrador(claveBorrador, { texto, pendiente: envio });
    envioActivo.current = true;
    setEnviando(true);
    setFalloDeEnvio(null);
    try {
      const mensaje = await enviarMensaje(actual.interlocutor.id, envio.contenido, envio.id);
      if (!vigente.current) return;
      datos.current.chat = { ...actual, id: mensaje.conversacionId };
      datos.current.mensajes = unirMensajes(datos.current.mensajes, [mensaje]);
      setChat(datos.current.chat);
      setMensajes(datos.current.mensajes);
      setTexto((borrador) => (borrador === envio.contenido ? '' : borrador));
      pendiente.current = null;
      setError(null);
      guardarBorrador(claveBorrador, { texto: '', pendiente: null });
      refrescarMensajeria(usuarioId);
    } catch (fallo) {
      if (vigente.current) setFalloDeEnvio(clasificarFalloDeEnvio(fallo));
    } finally {
      envioActivo.current = false;
      if (vigente.current) setEnviando(false);
    }
  }

  const marcarVisible = useCallback(
    async (hasta: number) => {
      const actual = datos.current.chat;
      if (!actual?.id || hasta <= lectura.current) return;
      lecturaPendiente.current = Math.max(lecturaPendiente.current, hasta);
      if (leyendo.current) return;
      leyendo.current = true;
      try {
        do {
          const confirmar = lecturaPendiente.current;
          await leerConversacion(actual.id, confirmar);
          if (!vigente.current) return;
          lectura.current = Math.max(lectura.current, confirmar);
        } while (lecturaPendiente.current > lectura.current);
        // El socket sincroniza otros dispositivos; este refresco cubre la desconexión local.
        refrescarMensajeria(usuarioId);
      } catch {
        /* Conserva el indicador confirmado y permite reintentar al mostrar los mensajes otra vez. */
      } finally {
        leyendo.current = false;
      }
    },
    [usuarioId],
  );

  return {
    chat,
    mensajes,
    texto,
    setTexto,
    cargando,
    enviando,
    error,
    falloDeEnvio,
    hayMas: antesDe !== null,
    enviar,
    marcarVisible,
    reintentar: () => void cargar(),
    verAnteriores: () => {
      if (!cargando && antesDe) void cargar(antesDe);
    },
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorApi } from '../api/cliente';
import {
  enviarMensajeDeActividad,
  obtenerChatDeActividad,
  unirMensajesDeActividad,
  type HistorialDeActividad,
  type MensajeDeActividad,
} from '../api/chatActividad';
import { suscribirChatActividad } from '../comun/actualizacionesChatActividad';
import { suscribirActualizacionDeActividades } from '../comun/actualizacionesActividades';
import { useSesion } from '../sesion/SesionContexto';
import { guardarBorrador, obtenerBorrador } from './borradores';
import { nuevoIdEnvio } from './nuevoIdEnvio';

/** CU16: historial paginado, invalidaciones en vivo y borradores conservados ante fallas. */
export function useChatActividad(actividadId: string) {
  const { sesion } = useSesion();
  const usuarioId = sesion?.usuario.id ?? '';
  const clave = `actividad:${sesion?.token}:${actividadId}`;
  const [chat, setChat] = useState<HistorialDeActividad | null>(null);
  const [mensajes, setMensajes] = useState<MensajeDeActividad[]>([]);
  const [texto, setTexto] = useState(() => obtenerBorrador(clave).texto);
  const [error, setError] = useState<string | null>(null);
  const [sinAcceso, setSinAcceso] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [antesDe, setAntesDe] = useState<number | null>(null);
  const version = useRef(0);
  const datos = useRef({ chat: null as HistorialDeActividad | null, mensajes: [] as MensajeDeActividad[] });
  const cursor = useRef<number | undefined>(undefined);
  const cargaActiva = useRef(false);
  const repetirCarga = useRef(false);
  const envioActivo = useRef(false);
  const pendiente = useRef(obtenerBorrador(clave).pendiente);

  const registrarFallo = useCallback((fallo: unknown) => {
    setError(fallo instanceof Error ? fallo.message : 'No pudimos cargar el chat. Reintentá.');
    if (fallo instanceof ErrorApi && fallo.estado === 403) {
      // RN2 / E2: revocar también el historial que ya estaba visible.
      datos.current = { chat: null, mensajes: [] };
      setChat(null);
      setMensajes([]);
      cursor.current = undefined;
      setAntesDe(null);
      setSinAcceso(true);
    }
    if (fallo instanceof ErrorApi && fallo.codigo === 'CHAT_SOLO_LECTURA') {
      setChat((actual) => (actual ? { ...actual, soloLectura: true } : null));
      if (datos.current.chat) datos.current.chat = { ...datos.current.chat, soloLectura: true };
    }
  }, []);

  const cargar = useCallback(
    async (anterior?: number) => {
      if (cargaActiva.current) {
        repetirCarga.current = true;
        return;
      }
      const actual = version.current;
      cargaActiva.current = true;
      setCargando(true);
      try {
        let siguiente = anterior === undefined ? cursor.current : undefined;
        let hayMasNovedades = false;
        do {
          const pagina = await obtenerChatDeActividad(
            actividadId,
            anterior !== undefined ? { antesDe: anterior } : siguiente !== undefined ? { despuesDe: siguiente } : {},
          );
          if (actual !== version.current) return;
          datos.current.chat = pagina;
          datos.current.mensajes = pagina.historialVencido
            ? []
            : unirMensajesDeActividad(datos.current.mensajes, pagina.mensajes);
          setChat(pagina);
          setMensajes(datos.current.mensajes);
          setSinAcceso(false);
          if (anterior !== undefined || siguiente === undefined) setAntesDe(pagina.antesDe);
          // Un envío propio no adelanta este cursor: podría saltar mensajes ajenos aún no descargados.
          if (anterior === undefined && pagina.mensajes.length) cursor.current = pagina.mensajes.at(-1)!.secuencia;
          siguiente = pagina.despuesDe ?? undefined;
          hayMasNovedades = anterior === undefined && siguiente !== undefined;
        } while (hayMasNovedades);
        setError(null);
      } catch (fallo) {
        if (actual === version.current) registrarFallo(fallo);
      } finally {
        if (actual === version.current) {
          cargaActiva.current = false;
          setCargando(false);
          if (repetirCarga.current) {
            repetirCarga.current = false;
            void cargar();
          }
        }
      }
    },
    [actividadId, registrarFallo],
  );

  useEffect(() => {
    const ciclo = version.current + 1;
    version.current = ciclo;
    cargaActiva.current = false;
    repetirCarga.current = false;
    datos.current = { chat: null, mensajes: [] };
    cursor.current = undefined;
    pendiente.current = obtenerBorrador(clave).pendiente;
    setChat(null);
    setMensajes([]);
    setTexto(obtenerBorrador(clave).texto);
    setSinAcceso(false);
    setAntesDe(null);
    void cargar();
    const refrescar = () => {
      if (version.current === ciclo) void cargar();
    };
    const desconectarChat = suscribirChatActividad(usuarioId, actividadId, refrescar);
    const desconectarActividad = suscribirActualizacionDeActividades(usuarioId, refrescar);
    return () => {
      version.current = ciclo + 1;
      desconectarChat();
      desconectarActividad();
    };
  }, [actividadId, usuarioId, clave, cargar]);

  function cambiarTexto(nuevoTexto: string) {
    setTexto(nuevoTexto);
    guardarBorrador(clave, { texto: nuevoTexto, pendiente: pendiente.current });
  }

  useEffect(() => {
    if (!chat?.historialVenceEn || chat.historialVencido) return;
    const espera = Math.max(0, new Date(chat.historialVenceEn).getTime() - Date.now());
    const temporizador = setTimeout(
      () => {
        if (new Date(chat.historialVenceEn!).getTime() <= Date.now()) {
          datos.current.mensajes = [];
          setMensajes([]);
          setChat((actual) => (actual ? { ...actual, historialVencido: true } : null));
        }
        void cargar();
      },
      Math.min(2147483647, espera),
    );
    return () => clearTimeout(temporizador);
  }, [chat, cargar]);

  async function enviar() {
    const cabecera = datos.current.chat;
    if (envioActivo.current || !cabecera || cabecera.soloLectura || sinAcceso) return;
    if (!texto.trim() || Array.from(texto).length > cabecera.maxCaracteres) {
      setError(`Escribí un mensaje de hasta ${cabecera.maxCaracteres} caracteres.`);
      return;
    }
    if (!pendiente.current || pendiente.current.contenido !== texto) pendiente.current = { contenido: texto, id: nuevoIdEnvio() };
    const envio = pendiente.current;
    const actual = version.current;
    guardarBorrador(clave, { texto, pendiente: envio });
    envioActivo.current = true;
    setEnviando(true);
    try {
      const mensaje = await enviarMensajeDeActividad(actividadId, envio.contenido, envio.id);
      if (actual !== version.current) return;
      datos.current.mensajes = unirMensajesDeActividad(datos.current.mensajes, [mensaje]);
      setMensajes(datos.current.mensajes);
      pendiente.current = null;
      guardarBorrador(clave, { texto: '', pendiente: null });
      setTexto((borrador) => (borrador === envio.contenido ? '' : borrador));
      setError(null);
      void cargar();
    } catch (fallo) {
      if (actual === version.current) registrarFallo(fallo);
    } finally {
      envioActivo.current = false;
      if (actual === version.current) setEnviando(false);
    }
  }

  return {
    chat,
    mensajes,
    texto,
    setTexto: cambiarTexto,
    cargando,
    enviando,
    error,
    sinAcceso,
    enviar,
    hayMas: antesDe !== null,
    reintentar: () => void cargar(),
    verAnteriores: () => {
      if (!cargando && antesDe !== null) void cargar(antesDe);
    },
  };
}

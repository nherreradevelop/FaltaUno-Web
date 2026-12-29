import { useEffect, useRef } from 'react';
import { formatearFechaHora } from '../comun/formato';
import { useChatActividad } from '../mensajeria/useChatActividad';
import { IconoEnviar } from './Iconos';
import './ChatDeActividad.css';

/** CU16 FP: conversación del grupo dentro de la pestaña del detalle. */
export function ChatDeActividad({ actividadId }: { actividadId: string }) {
  const chat = useChatActividad(actividadId);
  const historial = useRef<HTMLDivElement>(null);
  const seguirFinal = useRef(true);
  const ultimoId = chat.mensajes.at(-1)?.id;
  const caracteres = Array.from(chat.texto).length;
  const maximo = chat.chat?.maxCaracteres ?? 0;

  useEffect(() => {
    if (historial.current && seguirFinal.current) historial.current.scrollTop = historial.current.scrollHeight;
  }, [ultimoId]);

  return (
    <section className="chat-actividad" aria-label="Chat de la actividad">
      <h2>Chat de la actividad</h2>
      <div
        ref={historial}
        className="chat-actividad__historial"
        role="log"
        aria-label="Historial del chat de la actividad"
        aria-live="polite"
        onScroll={() => {
          const zona = historial.current;
          if (zona) seguirFinal.current = zona.scrollHeight - zona.scrollTop - zona.clientHeight < 80;
        }}
      >
        {chat.hayMas && (
          <button
            type="button"
            className="boton-secundario"
            disabled={chat.cargando}
            onClick={() => {
              seguirFinal.current = false;
              chat.verAnteriores();
            }}
          >
            Ver mensajes anteriores
          </button>
        )}
        {chat.cargando && !chat.chat && (
          <div className="mensajeria__esqueleto" role="status">
            Cargando mensajes…
          </div>
        )}
        {!chat.cargando && chat.chat && !chat.mensajes.length && (
          <p className="texto-suave">
            {chat.chat.historialVencido
              ? 'El período de conservación del historial terminó.'
              : 'Todavía no hay mensajes en el chat de la actividad.'}
          </p>
        )}
        {chat.mensajes.map((mensaje) => (
          <article
            key={mensaje.id}
            className={`chat-actividad__mensaje${mensaje.esPropio ? ' chat-actividad__mensaje--propio' : ''}`}
          >
            <strong>{mensaje.esPropio ? 'Vos' : (mensaje.emisor?.nombre ?? 'Usuario eliminado')}</strong>
            <p>{mensaje.contenido}</p>
            <time dateTime={mensaje.enviadoEn}>{formatearFechaHora(mensaje.enviadoEn)}</time>
          </article>
        ))}
      </div>
      {chat.error && (
        <div className="aviso-error" role="alert">
          <span>{chat.error}</span>
          {!chat.sinAcceso && (
            <button type="button" className="boton-secundario" disabled={chat.cargando} onClick={chat.reintentar}>
              Reintentar carga
            </button>
          )}
        </div>
      )}
      {chat.chat?.soloLectura && (
        <p className="texto-suave" role="status">
          El chat de la actividad está en modo solo lectura.
        </p>
      )}
      {!chat.sinAcceso && !chat.chat?.soloLectura && (
        <form
          onSubmit={(evento) => {
            evento.preventDefault();
            seguirFinal.current = true;
            void chat.enviar();
          }}
        >
          <label htmlFor={`mensaje-actividad-${actividadId}`}>Mensaje al grupo</label>
          <div
            className={`chat-actividad__entrada${maximo > 0 && caracteres > maximo ? ' chat-actividad__entrada--invalida' : ''}`}
          >
            <textarea
              id={`mensaje-actividad-${actividadId}`}
              value={chat.texto}
              onChange={(evento) => chat.setTexto(evento.target.value)}
              disabled={!chat.chat || chat.enviando}
              rows={2}
              placeholder="Escribí tu mensaje"
              aria-describedby={`contador-actividad-${actividadId}`}
              aria-invalid={maximo > 0 && caracteres > maximo}
            />
            <button
              type="submit"
              className="mensajeria__enviar"
              disabled={!chat.chat || chat.enviando || !chat.texto.trim() || caracteres > maximo}
              aria-busy={chat.enviando}
              aria-label={chat.enviando ? 'Enviando mensaje' : 'Enviar mensaje'}
              title={chat.enviando ? 'Enviando…' : 'Enviar mensaje'}
            >
              {chat.enviando ? <span className="mensajeria__cargando" aria-hidden="true" /> : <IconoEnviar />}
            </button>
          </div>
          <span id={`contador-actividad-${actividadId}`} className="texto-suave">
            {maximo > 0 ? `${caracteres} / ${maximo} caracteres` : 'Cargando límite de caracteres…'}
          </span>
        </form>
      )}
    </section>
  );
}

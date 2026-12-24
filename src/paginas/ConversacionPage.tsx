import { Fragment, useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { Link, useParams } from 'react-router';
import type { ConversacionChat } from '../api/mensajeria';
import { AvatarDeConversacion } from '../componentes/AvatarDeConversacion';
import { IconoAlerta, IconoCandado, IconoEnviar, IconoVolver } from '../componentes/Iconos';
import { formatearHora } from '../comun/formato';
import { debeMostrarContador, filasDeMensajes, type FilaDeMensaje } from '../mensajeria/presentacion';
import { useConversacion } from '../mensajeria/useMensajeria';

export function ConversacionPage() {
  const { id, usuarioId } = useParams();
  return <Conversacion key={id ?? usuarioId} id={id} usuarioId={usuarioId} />;
}

/** CU07 FP/E/ER: lectura al mostrarse en primer plano; conserva el texto si falla el envío. */
function Conversacion({ id, usuarioId }: { id?: string; usuarioId?: string }) {
  const chat = useConversacion(id, usuarioId);
  const historial = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLTextAreaElement>(null);
  const seguirFinal = useRef(true);
  const caracteres = Array.from(chat.texto).length;
  const maximo = chat.chat?.maxCaracteres ?? 2200;
  const fallo = chat.falloDeEnvio;
  const mostrarContador = debeMostrarContador(caracteres, maximo);
  const envioInactivo = chat.enviando || !chat.chat || !chat.texto.trim() || caracteres > maximo;

  // El campo crece con el borrador sin desplazar la barra fuera de la conversación.
  useLayoutEffect(() => {
    const campo = entrada.current;
    if (!campo) return;
    campo.style.height = '0px';
    campo.style.height = Math.min(campo.scrollHeight + campo.offsetHeight - campo.clientHeight, 144) + 'px';
    if (historial.current && seguirFinal.current) historial.current.scrollTop = historial.current.scrollHeight;
  }, [chat.texto]);
  const ultimoId = chat.mensajes.at(-1)?.id;
  const { marcarVisible, mensajes } = chat;

  // También al aparecer un aviso de fallo, que le saca alto al historial
  useEffect(() => {
    if (!historial.current || !seguirFinal.current) return;
    historial.current.scrollTop = historial.current.scrollHeight;
  }, [ultimoId, fallo]);

  useEffect(() => {
    const zona = historial.current;
    if (!zona) return;
    const vistos = new Set<number>();
    function confirmar() {
      if (document.visibilityState === 'visible' && document.hasFocus() && vistos.size) void marcarVisible(Math.max(...vistos));
    }
    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          const numero = Number((entrada.target as HTMLElement).dataset.secuencia);
          if (entrada.isIntersecting) vistos.add(numero);
          else vistos.delete(numero);
        }
        confirmar();
      },
      { root: zona, threshold: 0.1 },
    );
    zona.querySelectorAll('[data-secuencia]').forEach((elemento) => observador.observe(elemento));
    document.addEventListener('visibilitychange', confirmar);
    window.addEventListener('focus', confirmar);
    return () => {
      observador.disconnect();
      document.removeEventListener('visibilitychange', confirmar);
      window.removeEventListener('focus', confirmar);
    };
  }, [mensajes, marcarVisible]);

  function enviar() {
    seguirFinal.current = true;
    void chat.enviar();
  }

  /** Enter envía y Shift + Enter baja de línea. Mientras se compone un carácter (acentos, otros idiomas), Enter lo confirma. */
  function enviarConEnter(evento: KeyboardEvent<HTMLTextAreaElement>) {
    if (evento.key !== 'Enter' || evento.shiftKey || evento.nativeEvent.isComposing) return;
    evento.preventDefault();
    if (!envioInactivo) enviar();
  }

  return (
    <div className="mensajeria">
      <CabeceraDeConversacion chat={chat.chat} />
      <div
        ref={historial}
        className="mensajeria__historial"
        role="log"
        aria-label="Historial de mensajes"
        onScroll={() => {
          const zona = historial.current;
          if (zona) seguirFinal.current = zona.scrollHeight - zona.scrollTop - zona.clientHeight < 80;
        }}
      >
        {chat.hayMas && (
          <button className="boton-secundario" disabled={chat.cargando} onClick={chat.verAnteriores}>
            Ver mensajes anteriores
          </button>
        )}
        {chat.cargando && !chat.mensajes.length && (
          <div className="mensajeria__esqueleto" role="status">
            Cargando mensajes…
          </div>
        )}
        {!chat.cargando && chat.chat && !chat.mensajes.length && (
          <p className="mensajeria__vacio">
            {chat.chat.soloLectura ? 'No hay mensajes en el historial.' : 'Escribí para iniciar la conversación.'}
          </p>
        )}
        {filasDeMensajes(chat.mensajes).map((fila) => (
          <Fragment key={fila.mensaje.id}>
            {fila.separador && <span className="mensajeria__dia">{fila.separador}</span>}
            <Mensaje fila={fila} autor={chat.chat?.interlocutor.nombre ?? ''} />
          </Fragment>
        ))}
      </div>
      {chat.error && (
        <div className="mensajeria__fallo" role="alert">
          <IconoAlerta />
          <span>{chat.error}</span>
          <button type="button" className="boton-secundario boton-secundario--peligro" onClick={chat.reintentar}>
            Reintentar carga
          </button>
        </div>
      )}
      {fallo && (
        <div className="mensajeria__fallo" role="alert">
          <IconoAlerta />
          <span>{fallo.mensaje}</span>
          {fallo.sePuedeReintentar && (
            <button type="button" className="boton-secundario boton-secundario--peligro" onClick={enviar}>
              Reintentar
            </button>
          )}
        </div>
      )}
      {chat.chat?.soloLectura ? (
        <p className="mensajeria__aviso" role="status">
          <IconoCandado />
          Esta conversación es de solo lectura porque la cuenta fue cerrada.
        </p>
      ) : (
        <form
          className="mensajeria__compositor"
          onSubmit={(evento) => {
            evento.preventDefault();
            enviar();
          }}
        >
          <div className="mensajeria__barra">
            <label htmlFor="mensaje" className="solo-lectores">
              Mensaje
            </label>
            <textarea
              ref={entrada}
              id="mensaje"
              placeholder="Escribí tu mensaje"
              value={chat.texto}
              onChange={(evento) => chat.setTexto(evento.target.value)}
              onKeyDown={enviarConEnter}
              aria-describedby={mostrarContador ? 'contador-mensaje' : undefined}
              aria-invalid={caracteres > maximo}
              rows={1}
            />
            <button
              type="submit"
              className="mensajeria__enviar"
              disabled={envioInactivo}
              aria-busy={chat.enviando}
              aria-label={chat.enviando ? 'Enviando mensaje' : 'Enviar mensaje'}
              title={chat.enviando ? 'Enviando…' : 'Enviar mensaje'}
            >
              {chat.enviando ? <span className="mensajeria__cargando" aria-hidden="true" /> : <IconoEnviar />}
            </button>
          </div>
          {mostrarContador && (
            <span
              id="contador-mensaje"
              className={'mensajeria__contador' + (caracteres > maximo ? ' mensajeria__contador--excedido' : '')}
            >
              {caracteres} / {maximo}
            </span>
          )}
        </form>
      )}
    </div>
  );
}

/** El nombre y la foto llevan al perfil del otro usuario, salvo que haya cerrado su cuenta. */
function CabeceraDeConversacion({ chat }: { chat: ConversacionChat | null }) {
  return (
    <header className="mensajeria__cabecera">
      <Link to="/mensajes" className="boton-redondo mensajeria__volver" aria-label="Volver a mensajes" title="Volver a mensajes">
        <IconoVolver />
      </Link>
      {chat && <Interlocutor interlocutor={chat.interlocutor} />}
    </header>
  );
}

function Interlocutor({ interlocutor }: { interlocutor: ConversacionChat['interlocutor'] }) {
  const contenido = (
    <>
      <AvatarDeConversacion interlocutor={interlocutor} tamano={44} />
      <h2>{interlocutor.nombre}</h2>
    </>
  );
  if (interlocutor.id === null) return <div className="mensajeria__persona">{contenido}</div>;
  return (
    <Link to={`/usuarios/${interlocutor.id}`} className="mensajeria__persona" title="Ver perfil">
      {contenido}
    </Link>
  );
}

function Mensaje({ fila, autor }: { fila: FilaDeMensaje; autor: string }) {
  const { mensaje, cierraTanda } = fila;
  const clases = ['mensajeria__mensaje'];
  if (mensaje.esPropio) clases.push('mensajeria__mensaje--propio');
  if (cierraTanda) clases.push('mensajeria__mensaje--cierra');
  return (
    <article data-secuencia={mensaje.secuencia} className={clases.join(' ')}>
      <p className="mensajeria__burbuja">
        <span className="solo-lectores">{mensaje.esPropio ? 'Vos' : autor}: </span>
        {mensaje.contenido}
      </p>
      {cierraTanda && <time dateTime={mensaje.enviadoEn}>{formatearHora(mensaje.enviadoEn)}</time>}
    </article>
  );
}

import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link, useParams } from 'react-router';
import { Avatar } from '../componentes/Avatar';
import { IconoEnviar, IconoVolver } from '../componentes/Iconos';
import { useConversaciones, useConversacion } from '../mensajeria/useMensajeria';

/** CU07 A1: las conversaciones privadas tienen su propio indicador, separado de la campana. */
export function MensajesPage() {
  const lista = useConversaciones();
  return (
    <main className="mensajeria pagina">
      <h1>Mensajes</h1>
      <p className="mensajeria__ayuda">
        Tus conversaciones privadas. Conservamos los mensajes durante seis meses desde su envío.
      </p>
      {lista.cargando && !lista.conversaciones.length && (
        <div className="mensajeria__esqueleto" role="status">
          Cargando conversaciones…
        </div>
      )}
      {!lista.cargando && !lista.error && !lista.conversaciones.length && (
        <p>No tenés conversaciones por ahora. Podés enviar un mensaje desde el perfil de otra persona.</p>
      )}
      <ul className="mensajeria__lista">
        {lista.conversaciones.map((chat) => (
          <li key={chat.id}>
            <Link to={`/mensajes/${chat.id}`} className="mensajeria__fila">
              <Avatar nombre={chat.interlocutor.nombre} fotoUrl={chat.interlocutor.fotoUrl} tamano={44} />
              <span>
                <strong>{chat.interlocutor.nombre}</strong>
                <span className="mensajeria__resumen">{chat.ultimoMensaje?.contenido}</span>
              </span>
              {chat.sinLeer && <span className="mensajeria__indicador">Sin leer</span>}
              <time dateTime={chat.ultimoMensaje?.enviadoEn}>
                {chat.ultimoMensaje && new Date(chat.ultimoMensaje.enviadoEn).toLocaleString()}
              </time>
            </Link>
          </li>
        ))}
      </ul>
      {lista.error && (
        <p role="alert">
          {lista.error}{' '}
          <button className="boton-secundario" onClick={lista.reintentar}>
            Reintentar
          </button>
        </p>
      )}
      {lista.hayMas && (
        <button className="boton-secundario" disabled={lista.cargando} onClick={lista.verMas}>
          {lista.cargando ? 'Cargando…' : 'Ver más conversaciones'}
        </button>
      )}
    </main>
  );
}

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

  useEffect(() => {
    if (!historial.current || !seguirFinal.current) return;
    historial.current.scrollTop = historial.current.scrollHeight;
  }, [ultimoId]);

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

  return (
    <main className="mensajeria mensajeria--chat pagina">
      <header className="mensajeria__cabecera">
        <Link to="/mensajes" className="mensajeria__volver" aria-label="Volver a mensajes" title="Volver a mensajes">
          <IconoVolver />
        </Link>
        <Avatar
          nombre={chat.chat?.interlocutor.nombre ?? 'Conversación'}
          fotoUrl={chat.chat?.interlocutor.fotoUrl ?? null}
          tamano={44}
        />
        <div className="mensajeria__persona">
          <h1>{chat.chat?.interlocutor.nombre ?? 'Conversación'}</h1>
          <span>Conversación privada</span>
        </div>
        {chat.chat?.interlocutor.id && (
          <Link className="mensajeria__perfil" to={'/usuarios/' + chat.chat.interlocutor.id}>
            Ver perfil
          </Link>
        )}
      </header>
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
          <p>No hay mensajes en el historial. {chat.chat.soloLectura ? '' : 'Escribí para iniciar la conversación.'}</p>
        )}
        {chat.mensajes.map((mensaje) => (
          <article
            key={mensaje.id}
            data-secuencia={mensaje.secuencia}
            className={`mensajeria__burbuja${mensaje.esPropio ? ' mensajeria__burbuja--propia' : ''}`}
          >
            <span className="solo-lectores">{mensaje.esPropio ? 'Vos' : chat.chat?.interlocutor.nombre}: </span>
            <p>{mensaje.contenido}</p>
            <time dateTime={mensaje.enviadoEn}>{new Date(mensaje.enviadoEn).toLocaleString()}</time>
          </article>
        ))}
      </div>
      {chat.error && (
        <p className="mensajeria__aviso" role="alert">
          {chat.error}{' '}
          <button className="boton-secundario" onClick={chat.reintentar}>
            Reintentar carga
          </button>
        </p>
      )}
      {chat.chat?.soloLectura ? (
        <p className="mensajeria__aviso" role="status">
          Esta conversación es de solo lectura porque la cuenta fue cerrada.
        </p>
      ) : (
        <form
          className="mensajeria__compositor"
          onSubmit={(evento) => {
            evento.preventDefault();
            seguirFinal.current = true;
            void chat.enviar();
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
              aria-describedby="contador-mensaje"
              aria-invalid={caracteres > maximo}
              rows={1}
            />
            <button
              className="boton mensajeria__enviar"
              disabled={envioInactivo}
              aria-busy={chat.enviando}
              aria-label={chat.enviando ? 'Enviando mensaje' : 'Enviar mensaje'}
              title={chat.enviando ? 'Enviando…' : 'Enviar mensaje'}
            >
              {chat.enviando ? <span className="mensajeria__cargando" aria-hidden="true" /> : <IconoEnviar />}
            </button>
          </div>
          <span
            id="contador-mensaje"
            className={'mensajeria__contador' + (caracteres > maximo ? ' mensajeria__contador--excedido' : '')}
          >
            {caracteres} / {maximo} caracteres
          </span>
        </form>
      )}
    </main>
  );
}

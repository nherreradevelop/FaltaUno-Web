import { useState } from 'react';
import { Link, useMatch, useOutlet } from 'react-router';
import type { ConversacionChat } from '../api/mensajeria';
import { AvatarDeConversacion } from '../componentes/AvatarDeConversacion';
import { IconoRedactar } from '../componentes/Iconos';
import { NuevoMensaje } from '../componentes/NuevoMensaje';
import { fechaDeConversacion, resumenDelMensaje } from '../mensajeria/presentacion';
import { useConversaciones } from '../mensajeria/useMensajeria';

/**
 * CU07 A1: a la izquierda las conversaciones y al costado la elegida (rutas hijas).
 * En pantallas angostas se ve una cosa por vez.
 */
export function MensajesPage() {
  const lista = useConversaciones();
  const conversacion = useOutlet();
  const [eligiendoAmigo, setEligiendoAmigo] = useState(false);
  const estaVacia = !lista.cargando && !lista.error && lista.conversaciones.length === 0;

  return (
    <main className={conversacion ? 'mensajes mensajes--abierta' : 'mensajes'}>
      <section className="mensajes__panel mensajes__lista" aria-label="Conversaciones">
        <header className="mensajes__encabezado">
          <h1>Mensajes</h1>
          <button
            type="button"
            className="boton-redondo boton-redondo--suave"
            onClick={() => setEligiendoAmigo(true)}
            aria-label="Nuevo mensaje"
            title="Nuevo mensaje"
          >
            <IconoRedactar />
          </button>
        </header>
        <ListaDeConversaciones lista={lista} estaVacia={estaVacia} />
      </section>

      <section className="mensajes__panel mensajes__conversacion" aria-label="Conversación">
        {conversacion ?? <SinConversacion estaVacia={estaVacia} alEscribir={() => setEligiendoAmigo(true)} />}
      </section>

      {eligiendoAmigo && <NuevoMensaje alCerrar={() => setEligiendoAmigo(false)} />}
    </main>
  );
}

interface PropsLista {
  lista: ReturnType<typeof useConversaciones>;
  estaVacia: boolean;
}

function ListaDeConversaciones({ lista, estaVacia }: PropsLista) {
  const idAbierto = useMatch('/mensajes/:id')?.params.id;
  const usuarioAbierto = useMatch('/mensajes/usuario/:usuarioId')?.params.usuarioId;

  function estaAbierta(chat: ConversacionChat): boolean {
    if (usuarioAbierto !== undefined) return chat.interlocutor.id === usuarioAbierto;
    return chat.id === idAbierto;
  }

  return (
    <div className="mensajes__desplazable">
      {lista.cargando && lista.conversaciones.length === 0 && (
        <div className="mensajeria__esqueleto" role="status">
          Cargando conversaciones…
        </div>
      )}
      {estaVacia && <p className="mensajes__texto">Acá van a aparecer tus conversaciones.</p>}
      <ul className="mensajes__filas">
        {lista.conversaciones.map((chat) => (
          <li key={chat.id}>
            <FilaDeConversacion chat={chat} abierta={estaAbierta(chat)} />
          </li>
        ))}
      </ul>
      {lista.error && (
        <div className="aviso-error amigos__error" role="alert">
          <span>{lista.error}</span>
          <button type="button" className="boton-secundario" onClick={lista.reintentar}>
            Reintentar
          </button>
        </div>
      )}
      {lista.hayMas && (
        <button type="button" className="boton-suave" disabled={lista.cargando} onClick={lista.verMas}>
          {lista.cargando ? 'Cargando…' : 'Ver más conversaciones'}
        </button>
      )}
      {lista.conversaciones.length > 0 && (
        <p className="mensajes__retencion">Conservamos los mensajes durante seis meses desde su envío.</p>
      )}
    </div>
  );
}

function FilaDeConversacion({ chat, abierta }: { chat: ConversacionChat; abierta: boolean }) {
  const enviadoEn = chat.ultimoMensaje?.enviadoEn;
  return (
    <Link
      to={`/mensajes/${chat.id}`}
      className={chat.sinLeer ? 'mensajes__fila mensajes__fila--sin-leer' : 'mensajes__fila'}
      aria-current={abierta ? 'page' : undefined}
    >
      <AvatarDeConversacion interlocutor={chat.interlocutor} tamano={48} />
      <span className="mensajes__datos">
        <span className="mensajes__renglon">
          <strong className="mensajes__nombre">{chat.interlocutor.nombre}</strong>
          {enviadoEn && (
            <time className="mensajes__fecha" dateTime={enviadoEn}>
              {fechaDeConversacion(enviadoEn)}
            </time>
          )}
        </span>
        <span className="mensajes__renglon">
          <span className="mensajes__resumen">{resumenDelMensaje(chat.ultimoMensaje)}</span>
          {chat.sinLeer && <span className="mensajes__punto" role="img" aria-label="Sin leer" />}
        </span>
      </span>
    </Link>
  );
}

function SinConversacion({ estaVacia, alEscribir }: { estaVacia: boolean; alEscribir: () => void }) {
  return (
    <div className="mensajes__sin-elegir">
      <DibujoDeGlobos />
      <h2>{estaVacia ? 'Todavía no tenés mensajes' : 'Elegí una conversación'}</h2>
      <p>
        {estaVacia
          ? 'Escribile a un amigo o a alguien con quien compartas una actividad.'
          : 'O empezá una nueva con alguno de tus amigos.'}
      </p>
      <button type="button" className="boton-secundario" onClick={alEscribir}>
        Escribirle a un amigo
      </button>
    </div>
  );
}

/** Un globo escrito y otro punteado, como el "lugar vacío" de la marca. */
function DibujoDeGlobos() {
  return (
    <svg className="mensajes__dibujo" width="132" height="76" viewBox="0 0 132 76" aria-hidden="true">
      <path
        className="mensajes__globo"
        d="M18 4h54a14 14 0 0 1 14 14v12a14 14 0 0 1-14 14H8a4 4 0 0 1-4-4V18A14 14 0 0 1 18 4z"
      />
      <circle className="mensajes__globo-punto" cx="30" cy="24" r="4.5" />
      <circle className="mensajes__globo-punto" cx="45" cy="24" r="4.5" />
      <circle className="mensajes__globo-punto" cx="60" cy="24" r="4.5" />
      <path
        className="mensajes__globo-vacio"
        d="M70 34h44a13 13 0 0 1 13 13v21a4 4 0 0 1-4 4H70a13 13 0 0 1-13-13V47a13 13 0 0 1 13-13z"
      />
    </svg>
  );
}

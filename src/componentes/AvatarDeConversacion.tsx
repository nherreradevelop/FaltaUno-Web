import type { ConversacionChat } from '../api/mensajeria';
import { Avatar } from './Avatar';
import { IconoPersona } from './Iconos';

/** Foto o iniciales del interlocutor; si cerró su cuenta, una silueta. */
export function AvatarDeConversacion({
  interlocutor,
  tamano,
}: {
  interlocutor: ConversacionChat['interlocutor'];
  tamano: number;
}) {
  if (interlocutor.id !== null) {
    return <Avatar nombre={interlocutor.nombre} fotoUrl={interlocutor.fotoUrl} tamano={tamano} />;
  }
  return (
    <span className="avatar mensajeria__avatar-cerrada" style={{ width: tamano, height: tamano }} aria-hidden="true">
      <IconoPersona />
    </span>
  );
}

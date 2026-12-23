import { useEffect, useRef, useState, type FormEvent } from 'react';
import { removerParticipante } from '../api/actividades';
import {
  LARGO_MAXIMO_MOTIVO_REMOCION,
  motivoParaEnviar,
  removerConResultado,
  textoDeInvitadosARemover,
  tituloDeRemocion,
  type ResultadoDeRemocionCerrada,
} from '../comun/remocionDeParticipante';
import { Boton } from './Boton';

interface PropsDialogo {
  actividadId: string;
  participante: { id: string; nombre: string; invitadosExternos: string[] };
  /** Cualquier resultado que cierra la confirmación (FP paso 9, E1, E2…). */
  alTerminar: (resultado: ResultadoDeRemocionCerrada) => void;
  /** A1: cerrar sin confirmar deja al participante en la actividad. */
  alCancelar: () => void;
}

/**
 * CU31 pasos 3 a 9: confirmación explícita (RN6) con el nombre, sus invitados externos (RN4) y un motivo opcional.
 * Si falla (ER1), queda abierta con lo que se escribió para reintentar.
 */
export function DialogoDeRemocion({ actividadId, participante, alTerminar, alCancelar }: PropsDialogo) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [motivo, setMotivo] = useState('');
  const [removiendo, setRemoviendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textoDeInvitados = textoDeInvitadosARemover(participante.invitadosExternos);

  // En desarrollo el efecto corre dos veces (StrictMode) y abrir un diálogo ya abierto es un error
  useEffect(() => {
    const elemento = dialogo.current;
    if (elemento && !elemento.open) {
      elemento.showModal();
    }
  }, []);

  async function confirmar(evento: FormEvent) {
    evento.preventDefault();
    setRemoviendo(true);
    setError(null);
    const resultado = await removerConResultado(
      () => removerParticipante(actividadId, participante.id, motivoParaEnviar(motivo)),
      participante.nombre,
    );
    if (resultado.cerrar) {
      alTerminar(resultado);
      return;
    }
    setError(resultado.mensaje); // ER1
    setRemoviendo(false);
  }

  return (
    <dialog
      ref={dialogo}
      className="dialogo dialogo-remocion"
      aria-labelledby="remocion-titulo"
      onCancel={(evento) => {
        evento.preventDefault();
        if (!removiendo) alCancelar();
      }}
    >
      <form onSubmit={(evento) => void confirmar(evento)} noValidate>
        <h2 id="remocion-titulo" className="dialogo__titulo">
          {tituloDeRemocion(participante.nombre)}
        </h2>
        {textoDeInvitados && <p className="dialogo-remocion__invitados">{textoDeInvitados}</p>}

        <div className="campo">
          <label htmlFor="remocion-motivo">Motivo (opcional)</label>
          <textarea
            id="remocion-motivo"
            className="dialogo-remocion__motivo"
            maxLength={LARGO_MAXIMO_MOTIVO_REMOCION}
            rows={3}
            value={motivo}
            onChange={(evento) => setMotivo(evento.target.value)}
            disabled={removiendo}
          />
        </div>

        {error && (
          <p className="aviso-error" role="alert">
            {error}
          </p>
        )}

        <div className="dialogo__acciones">
          <button type="button" className="boton-secundario" onClick={alCancelar} disabled={removiendo}>
            Cancelar
          </button>
          <Boton type="submit" className="boton boton--peligro" cargando={removiendo} textoCargando="Removiendo…">
            Remover participante
          </Boton>
        </div>
      </form>
    </dialog>
  );
}

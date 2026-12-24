import { useNavigate } from 'react-router';
import { ErrorDeLista, EsqueletoDeLista, PieVerMas } from '../amigos/EstadosDeLista';
import { useListaDeAmigos } from '../amigos/useListaDeAmigos';
import { MENSAJES_AMIGOS } from '../paginas/mensajesAmigos';
import { Avatar } from './Avatar';
import { Ventana } from './Ventana';

/** Esta ventana no opera sobre los amigos: no hay avisos para mostrar. */
const sinAvisos = () => undefined;

/** CU07 FP paso 1: elegir a un amigo para iniciar una conversación o seguir la que ya existe. */
export function NuevoMensaje({ alCerrar }: { alCerrar: () => void }) {
  const navegar = useNavigate();
  const { estado, reintentar, verMas } = useListaDeAmigos('amigos', sinAvisos);

  function elegir(usuarioId: string) {
    alCerrar();
    navegar(`/mensajes/usuario/${usuarioId}`);
  }

  return (
    <Ventana titulo="¿A quién le escribís?" alCerrar={alCerrar}>
      <div className="ventana__cuerpo">
        {estado.tipo === 'cargando' && <EsqueletoDeLista />}
        {estado.tipo === 'error' && <ErrorDeLista alReintentar={reintentar} />}
        {estado.tipo === 'listo' && estado.elementos.length === 0 && (
          <p className="texto-suave">{MENSAJES_AMIGOS.vacio.amigos}</p>
        )}
        {estado.tipo === 'listo' && (
          <ul className="amigos__lista">
            {estado.elementos.map(({ clave, usuario }) => (
              <li key={clave}>
                <button type="button" className="nuevo-mensaje__amigo" onClick={() => elegir(usuario.id)}>
                  <Avatar nombre={usuario.nombre} fotoUrl={usuario.fotoUrl} tamano={44} />
                  <span className="amigos__nombre">{usuario.nombre}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {estado.tipo === 'listo' && estado.hayMas && (
          <PieVerMas texto="Ver más" cargando={estado.cargandoMas} huboError={estado.errorAlVerMas} alPresionar={verMas} />
        )}
      </div>
    </Ventana>
  );
}

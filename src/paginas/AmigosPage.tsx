import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { BloqueDeAmigos } from '../amigos/BloqueDeAmigos';
import { ListaDeSolicitudes, PestanasDeSolicitudes } from '../amigos/BloqueDeSolicitudes';
import { PieVerMas } from '../amigos/EstadosDeLista';
import { useSolicitudesRecibidas } from '../amigos/ProveedorAmigos';
import { useListaDeAmigos, type AvisoDeAmigos } from '../amigos/useListaDeAmigos';
import { IconoAgregarAmigo } from '../componentes/Iconos';
import { Ventana } from '../componentes/Ventana';
import { solicitudesDesdeLaUrl, type PestanaDeSolicitudes } from './mensajesAmigos';

/** CU30: pantalla de búsqueda de usuarios. */
const RUTA_BUSCAR_USUARIOS = '/usuarios/buscar';

/** Solicitudes que entran en el bloque; el resto se ve en la ventana. */
const SOLICITUDES_EN_EL_BLOQUE = 5;

/**
 * W – CU06 Gestionar lista de amigos: a la izquierda los amigos (A3) y a la derecha las solicitudes, con las pestañas
 * Recibidas (A1 y A2) y Enviadas (A4). La pestaña va en la URL para que la notificación abra "Recibidas" (CU40 V3).
 * "Agregar amigos" lleva a buscar usuarios (CU30).
 */
export function AmigosPage() {
  const [parametros, setParametros] = useSearchParams();
  const pestana = solicitudesDesdeLaUrl(parametros.get('pestana'));
  const recibidasPendientes = useSolicitudesRecibidas();
  const [aviso, setAviso] = useState<AvisoDeAmigos>(null);
  const [verTodas, setVerTodas] = useState(false);

  const amigos = useListaDeAmigos('amigos', setAviso);
  const recibidas = useListaDeAmigos('recibidas', setAviso);
  const enviadas = useListaDeAmigos('enviadas', setAviso);
  const solicitudes = pestana === 'recibidas' ? recibidas : enviadas;
  const { estado } = solicitudes;
  const quedanAfuera = estado.tipo === 'listo' && estado.elementos.length > SOLICITUDES_EN_EL_BLOQUE;

  // El contador llega aparte de la lista: nunca se anuncian menos de las que ya se cargaron
  const cantidadDeRecibidas = Math.max(recibidasPendientes, estado.tipo === 'listo' ? estado.elementos.length : 0);

  function elegirPestana(elegida: PestanaDeSolicitudes) {
    setAviso(null);
    setParametros({ pestana: elegida }, { replace: true });
  }

  const pestanas = <PestanasDeSolicitudes activa={pestana} recibidasPendientes={recibidasPendientes} alElegir={elegirPestana} />;

  return (
    <main className="amigos">
      <div className="amigos__encabezado">
        <h1>Amigos</h1>
        {/* CU30 FP paso 1 */}
        <Link to={RUTA_BUSCAR_USUARIOS} className="boton-secundario enlace-boton boton-con-icono">
          <IconoAgregarAmigo />
          Agregar amigos
        </Link>
      </div>

      {!verTodas && <Aviso aviso={aviso} />}

      <div className="amigos__bloques">
        <BloqueDeAmigos lista={amigos} />
        <aside className="tarjeta amigos__bloque amigos__bloque--solicitudes" aria-label="Solicitudes de amistad">
          {pestanas}
          <ListaDeSolicitudes pestana={pestana} lista={solicitudes} limite={SOLICITUDES_EN_EL_BLOQUE} />
          {quedanAfuera && (
            <div className="amigos__pie">
              <button type="button" className="boton-suave" onClick={() => setVerTodas(true)}>
                {pestana === 'recibidas' ? `Ver las ${cantidadDeRecibidas}` : 'Ver todas las enviadas'}
              </button>
            </div>
          )}
        </aside>
      </div>

      {verTodas && (
        <Ventana titulo="Solicitudes" encabezado={pestanas} ancha alCerrar={() => setVerTodas(false)}>
          <Aviso aviso={aviso} />
          <div className="ventana__cuerpo ventana__cuerpo--alto-fijo">
            <ListaDeSolicitudes pestana={pestana} lista={solicitudes} enColumnas />
            {estado.tipo === 'listo' && estado.hayMas && (
              <PieVerMas
                texto="Ver más"
                cargando={estado.cargandoMas}
                huboError={estado.errorAlVerMas}
                alPresionar={solicitudes.verMas}
              />
            )}
          </div>
        </Ventana>
      )}
    </main>
  );
}

function Aviso({ aviso }: { aviso: AvisoDeAmigos }) {
  if (aviso === null) return null;
  const esExito = aviso.tipo === 'exito';
  return (
    <p className={esExito ? 'aviso-exito' : 'aviso-error'} role={esExito ? 'status' : 'alert'}>
      {aviso.mensaje}
    </p>
  );
}

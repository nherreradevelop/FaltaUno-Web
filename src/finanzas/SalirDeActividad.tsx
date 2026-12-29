import { useState } from 'react';
import type { OpcionesFinanzas } from '../api/finanzas';
import type { GastoPorResolver, ResolucionDeGasto, SalidaDeActividad } from '../api/salida';
import { Ventana } from '../componentes/Ventana';
import { esPropia, nombreCompleto, nombreCorto } from '../comun/finanzas';
import { formatearMonto } from '../comun/formato';
import { textoDeQuienesQuedan, tituloDeSalida } from '../comun/salida';
import { useSalida } from '../hooks/useSalida';

interface Props {
  actividadId: string;
  nombreDeActividad: string;
  opciones: OpcionesFinanzas;
  alSalir: () => void;
  /** Lleva a la pestaña Gastos, donde se saldan las cuentas. */
  alIrAGastos: () => void;
  alCerrar: () => void;
}

/** W – CU12 V2: salir de la actividad, o qué falta resolver antes. */
export function SalirDeActividad({ actividadId, nombreDeActividad, opciones, alSalir, alIrAGastos, alCerrar }: Props) {
  const modelo = useSalida(actividadId);
  const { salida, error, ocupado } = modelo;

  async function salir() {
    if (await modelo.salir()) alSalir();
  }

  return (
    <Ventana titulo={tituloDeSalida(salida, nombreDeActividad)} alCerrar={alCerrar}>
      <div className="salida ventana__cuerpo ventana__cuerpo--alto" aria-busy={ocupado}>
        {error && (
          <p className="aviso-error" role="alert">
            {error}
          </p>
        )}
        {salida === null && !error && (
          <p className="texto-suave" role="status">
            Revisando tus gastos…
          </p>
        )}
        {salida === null && error && (
          <button type="button" className="boton-secundario" disabled={ocupado} onClick={() => void modelo.consultar()}>
            Reintentar
          </button>
        )}
        {salida && salida.gastosPorResolver.length > 0 && (
          <GastosPorResolver
            gastos={salida.gastosPorResolver}
            opciones={opciones}
            ocupado={ocupado}
            alResolver={(gastoId, resolucion) => void modelo.resolverGasto(gastoId, resolucion)}
          />
        )}
        {salida && salida.saldos.length > 0 && <SaldosAbiertos salida={salida} opciones={opciones} alIrAGastos={alIrAGastos} />}
        {salida?.puedeSalir && <ConfirmacionDeSalida salida={salida} />}

        <div className="dialogo__acciones">
          <button type="button" className="boton-secundario" disabled={ocupado && salida?.puedeSalir} onClick={alCerrar}>
            Seguir en la actividad
          </button>
          {salida?.puedeSalir && (
            <button
              type="button"
              className="boton boton--peligro"
              disabled={ocupado}
              aria-busy={ocupado}
              onClick={() => void salir()}
            >
              Salir de la actividad
            </button>
          )}
        </div>
      </div>
    </Ventana>
  );
}

/** Paso 4: cómo quedan los gastos de todos (Programada), o que todo quedó en cero (Iniciada). */
function ConfirmacionDeSalida({ salida }: { salida: SalidaDeActividad }) {
  if (salida.estado === 'iniciada') {
    return <p className="texto-suave">Tenés todo en cero. Los gastos en los que participaste quedan como están.</p>;
  }
  if (salida.recalculo.length === 0) {
    return <p className="texto-suave">Tu lugar y el de tus invitados quedan libres.</p>;
  }
  return (
    <>
      <p className="texto-suave">
        Tu lugar y el de tus invitados quedan libres. Los gastos se vuelven a dividir entre{' '}
        {textoDeQuienesQuedan(salida.personasQueQuedan)}:
      </p>
      <ul className="salida__recalculo">
        {salida.recalculo.map((cambio, indice) => (
          <li key={indice}>
            <span>{cambio.concepto}</span>
            <span>
              {formatearMonto(cambio.antesCentesimos)} → <strong>{formatearMonto(cambio.despuesCentesimos)}</strong> cada uno
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** E2 y E3: no alcanza con que el total dé cero, tiene que estar en cero con cada persona. */
function SaldosAbiertos({
  salida,
  opciones,
  alIrAGastos,
}: {
  salida: SalidaDeActividad;
  opciones: OpcionesFinanzas;
  alIrAGastos: () => void;
}) {
  return (
    <>
      <p className="texto-suave">
        {salida.estado === 'iniciada'
          ? 'La actividad ya empezó y te quedan saldos abiertos.'
          : 'Si salís ahora, te quedan saldos abiertos.'}{' '}
        Cuando estén todos en cero, vas a poder salir.
      </p>
      <ul className="salida__saldos">
        {salida.saldos.map((saldo) => (
          <li key={saldo.participacionId}>
            <span>
              {saldo.debe ? 'Le debés a' : 'Te debe'} {nombreCorto(opciones, saldo.participacionId)}
            </span>
            <strong className={saldo.debe ? 'tono-contra' : 'tono-favor'}>{formatearMonto(saldo.montoCentesimos)}</strong>
          </li>
        ))}
      </ul>
      <button type="button" className="boton" onClick={alIrAGastos}>
        Ir a Gastos
      </button>
    </>
  );
}

interface PropsGastosPorResolver {
  gastos: GastoPorResolver[];
  opciones: OpcionesFinanzas;
  ocupado: boolean;
  alResolver: (gastoId: string, resolucion: ResolucionDeGasto) => void;
}

/** A2: quien pagó algo indica quién le devolvió la plata, o elimina el gasto. */
function GastosPorResolver({ gastos, opciones, ocupado, alResolver }: PropsGastosPorResolver) {
  return (
    <>
      <p className="texto-suave">
        Pagaste {gastos.length === 1 ? 'un gasto' : `${gastos.length} gastos`} de esta actividad. Antes de salir, contanos qué
        pasó con esa plata.
      </p>
      <ul className="salida__gastos">
        {gastos.map((gasto) => (
          <li key={gasto.id}>
            <GastoAResolver gasto={gasto} opciones={opciones} ocupado={ocupado} alResolver={alResolver} />
          </li>
        ))}
      </ul>
    </>
  );
}

function GastoAResolver({
  gasto,
  opciones,
  ocupado,
  alResolver,
}: Omit<PropsGastosPorResolver, 'gastos'> & { gasto: GastoPorResolver }) {
  const [paso, setPaso] = useState<'elegir' | 'devuelto' | 'eliminar'>('elegir');
  const otrosParticipantes = opciones.personas.filter(
    (persona) => persona.invitadoId === null && persona.usuarioId !== null && !esPropia(opciones, persona.participacionId),
  );
  const { version } = gasto;
  return (
    <div className="gasto-a-resolver">
      <p className="gasto-a-resolver__titulo">
        <strong>{gasto.concepto}</strong>
        <strong>{formatearMonto(gasto.montoCentesimos)}</strong>
      </p>
      {paso === 'elegir' && (
        <div className="finanzas__acciones">
          {gasto.hayOtrosEnElReparto && (
            <button type="button" className="boton-secundario" disabled={ocupado} onClick={() => setPaso('devuelto')}>
              Me devolvieron la plata
            </button>
          )}
          <button
            type="button"
            className="boton-secundario boton-secundario--peligro"
            disabled={ocupado}
            onClick={() => setPaso('eliminar')}
          >
            Eliminar gasto
          </button>
        </div>
      )}
      {paso === 'devuelto' && (
        <fieldset className="gasto-a-resolver__personas" disabled={ocupado}>
          <legend>¿Quién te la devolvió? El gasto va a figurar como pagado por esa persona.</legend>
          {otrosParticipantes.map((persona) => (
            <button
              key={persona.id}
              type="button"
              className="boton-secundario"
              onClick={() => alResolver(gasto.id, { accion: 'devuelto', participacionId: persona.participacionId, version })}
            >
              {nombreCompleto(opciones, persona.participacionId)}
            </button>
          ))}
          <button type="button" className="boton-enlace" onClick={() => setPaso('elegir')}>
            Volver
          </button>
        </fieldset>
      )}
      {paso === 'eliminar' && (
        <>
          <p className="texto-suave">Se borra para todos y se actualizan los saldos.</p>
          <div className="finanzas__acciones">
            <button type="button" className="boton-secundario" disabled={ocupado} onClick={() => setPaso('elegir')}>
              Cancelar
            </button>
            <button
              type="button"
              className="boton boton--peligro"
              disabled={ocupado}
              onClick={() => alResolver(gasto.id, { accion: 'eliminar', version })}
            >
              Eliminar gasto
            </button>
          </div>
        </>
      )}
    </div>
  );
}

import { useState } from 'react';
import type { Movimiento } from '../api/finanzas';
import { obtenerGasto, type Balance, type Gasto } from '../api/gastos';
import { obtenerPago, type Pago } from '../api/pagos';
import { DialogoDeConfirmacion } from '../componentes/DialogoDeConfirmacion';
import { formatearMonto } from '../comun/formato';
import type { ModeloFinanzas } from '../hooks/useFinanzas';
import { AvisoDeOperacion } from './AvisoDeOperacion';
import { DetalleDeGasto, DetalleDePago } from './DetalleDeMovimiento';
import { FormularioGasto } from './FormularioGasto';
import { FormularioPago } from './FormularioPago';
import { TarjetaDeMovimientos } from './TarjetaDeMovimientos';
import { TarjetaDeSaldos } from './TarjetaDeSaldos';
import './estilos.css';

/** Una ventana a la vez. Los detalles guardan el id: muestran siempre lo último que llegó de la API. */
type VentanaAbierta =
  | { tipo: 'formularioGasto'; gasto: Gasto | null }
  | { tipo: 'formularioPago'; pago: Pago | null; balance: Balance | null }
  | { tipo: 'detalleGasto'; id: string }
  | { tipo: 'detallePago'; id: string }
  | { tipo: 'eliminarGasto'; gasto: Gasto }
  | { tipo: 'eliminarPago'; pago: Pago };

interface Props {
  actividadId: string;
  modelo: ModeloFinanzas;
}

/** W – CU34: pestaña Gastos. A la izquierda los movimientos; a la derecha, los saldos. */
export function PanelDeGastos({ actividadId, modelo }: Props) {
  const [ventana, setVentana] = useState<VentanaAbierta | null>(null);
  const [errorAlAbrir, setErrorAlAbrir] = useState('');
  const { finanzas, gasto: operacionGasto, pago: operacionPago } = modelo;

  if (finanzas === null) {
    return modelo.falla ? <FallaDeCarga modelo={modelo} /> : <EsqueletoDeGastos />;
  }

  const { opciones } = finanzas;
  const bloqueado =
    operacionGasto.ocupado || operacionPago.ocupado || operacionGasto.estaPendiente || operacionPago.estaPendiente;
  const hayFormulario = ventana?.tipo === 'formularioGasto' || ventana?.tipo === 'formularioPago';

  function abrir(nueva: VentanaAbierta | null) {
    operacionGasto.limpiarError();
    operacionPago.limpiarError();
    setErrorAlAbrir('');
    setVentana(nueva);
  }
  const cerrar = () => setVentana(null);

  function abrirMovimiento(movimiento: Movimiento) {
    if (movimiento.tipo === 'gasto') abrir({ tipo: 'detalleGasto', id: movimiento.gasto.id });
    if (movimiento.tipo === 'pago') abrir({ tipo: 'detallePago', id: movimiento.pago.id });
  }

  /** CU24 E3: trae la versión actual antes de editar o de volver a intentarlo. */
  async function editarGasto(id: string) {
    try {
      abrir({ tipo: 'formularioGasto', gasto: await obtenerGasto(actividadId, id) });
    } catch {
      abrir(null);
      setErrorAlAbrir('No pudimos abrir este gasto. Puede que lo hayan eliminado.');
    }
  }
  async function editarPago(id: string) {
    try {
      abrir({ tipo: 'formularioPago', pago: await obtenerPago(actividadId, id), balance: null });
    } catch {
      abrir(null);
      setErrorAlAbrir('No pudimos abrir este pago. Puede que lo hayan eliminado.');
    }
  }

  return (
    <div className="gastos">
      <div className="gastos__avisos">
        {modelo.aviso && !hayFormulario && (
          <p className="aviso-info" role="status">
            {modelo.aviso}
          </p>
        )}
        {errorAlAbrir && (
          <p className="aviso-error" role="alert">
            {errorAlAbrir}
          </p>
        )}
        {!hayFormulario && <AvisoDeOperacion operacion={operacionGasto} />}
        {!hayFormulario && <AvisoDeOperacion operacion={operacionPago} />}
        {modelo.falla && <FallaDeCarga modelo={modelo} />}
        {opciones.motivo && <p className="aviso-info">{opciones.motivo}</p>}
        {opciones.motivoPagos && opciones.motivoPagos !== opciones.motivo && <p className="aviso-info">{opciones.motivoPagos}</p>}
      </div>
      <TarjetaDeMovimientos
        finanzas={finanzas}
        bloqueado={bloqueado}
        cargandoMas={modelo.cargandoMas}
        alAgregar={() => abrir({ tipo: 'formularioGasto', gasto: null })}
        alAbrir={abrirMovimiento}
        alVerMas={() => void modelo.verMas()}
      />
      <TarjetaDeSaldos
        finanzas={finanzas}
        bloqueado={bloqueado}
        alPagar={(balance) => abrir({ tipo: 'formularioPago', pago: null, balance })}
      />
      {ventana && renderizarVentana(ventana)}
    </div>
  );

  function renderizarVentana(abierta: VentanaAbierta) {
    const comunes = { actividadId, opciones, bloqueado, alCerrar: cerrar };
    switch (abierta.tipo) {
      case 'formularioGasto':
        return (
          <FormularioGasto
            key={`${abierta.gasto?.id ?? 'nuevo'}:${abierta.gasto?.version ?? 0}`}
            {...comunes}
            gasto={abierta.gasto}
            operacion={operacionGasto}
            alGuardar={(datos) => modelo.guardarGasto(abierta.gasto ? 'editar' : 'registrar', datos, abierta.gasto)}
            alRevisar={() => abierta.gasto && void editarGasto(abierta.gasto.id)}
          />
        );
      case 'formularioPago':
        return (
          <FormularioPago
            key={`${abierta.pago?.id ?? 'nuevo'}:${abierta.pago?.version ?? 0}`}
            {...comunes}
            pago={abierta.pago}
            balance={abierta.balance}
            operacion={operacionPago}
            alGuardar={(datos) => modelo.guardarPago(abierta.pago ? 'editar' : 'registrar', datos, abierta.pago)}
            alRevisar={() => abierta.pago && void editarPago(abierta.pago.id)}
          />
        );
      case 'detalleGasto': {
        const gasto = buscarGasto(finanzas!.movimientos, abierta.id);
        return (
          gasto && (
            <DetalleDeGasto
              {...comunes}
              gasto={gasto}
              alEditar={() => void editarGasto(gasto.id)}
              alEliminar={() => abrir({ tipo: 'eliminarGasto', gasto })}
            />
          )
        );
      }
      case 'detallePago': {
        const pago = buscarPago(finanzas!.movimientos, abierta.id);
        return (
          pago && (
            <DetalleDePago
              {...comunes}
              pago={pago}
              alEditar={() => void editarPago(pago.id)}
              alEliminar={() => abrir({ tipo: 'eliminarPago', pago })}
            />
          )
        );
      }
      case 'eliminarGasto':
        return (
          <DialogoDeConfirmacion
            abierto
            titulo={`¿Eliminar “${abierta.gasto.concepto}”?`}
            detalle={`Se borra el gasto de ${formatearMonto(abierta.gasto.montoCentesimos)} y se actualizan los saldos de todos.`}
            textoConfirmar="Eliminar gasto"
            alCancelar={cerrar}
            alConfirmar={() => {
              cerrar();
              void modelo.guardarGasto('eliminar', null, abierta.gasto);
            }}
          />
        );
      case 'eliminarPago':
        return (
          <DialogoDeConfirmacion
            abierto
            titulo="¿Eliminar este pago?"
            detalle={`Se borra el pago de ${formatearMonto(abierta.pago.montoCentesimos)} y la deuda vuelve a aparecer.`}
            textoConfirmar="Eliminar pago"
            alCancelar={cerrar}
            alConfirmar={() => {
              cerrar();
              void modelo.guardarPago('eliminar', null, abierta.pago);
            }}
          />
        );
    }
  }
}

function buscarGasto(movimientos: Movimiento[], id: string): Gasto | null {
  for (const movimiento of movimientos) {
    if (movimiento.tipo === 'gasto' && movimiento.gasto.id === id) return movimiento.gasto;
  }
  return null;
}

function buscarPago(movimientos: Movimiento[], id: string): Pago | null {
  for (const movimiento of movimientos) {
    if (movimiento.tipo === 'pago' && movimiento.pago.id === id) return movimiento.pago;
  }
  return null;
}

/** CU34 ER1 */
function FallaDeCarga({ modelo }: { modelo: ModeloFinanzas }) {
  return (
    <div className="aviso-error actividad__error" role="alert">
      <span>{modelo.falla}</span>
      <button type="button" className="boton-secundario" disabled={modelo.cargando} onClick={() => void modelo.recargar()}>
        Reintentar
      </button>
    </div>
  );
}

function EsqueletoDeGastos() {
  return (
    <div className="esqueleto" role="status" aria-label="Cargando gastos">
      <div className="esqueleto__bloque esqueleto__bloque--titulo" />
      <div className="esqueleto__bloque esqueleto__bloque--grande" />
    </div>
  );
}

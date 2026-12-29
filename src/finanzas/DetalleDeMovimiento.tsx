import { useState, type ReactNode } from 'react';
import type { OpcionesFinanzas } from '../api/finanzas';
import type { Comprobante, Gasto } from '../api/gastos';
import type { Pago } from '../api/pagos';
import { Avatar } from '../componentes/Avatar';
import { IconoComprobante } from '../componentes/Iconos';
import { Ventana } from '../componentes/Ventana';
import {
  agruparPartes,
  describirMovimiento,
  esPropia,
  formatearDiaYMes,
  nombreCompleto,
  textoDelReparto,
  textoDeQuienPago,
} from '../comun/finanzas';
import { formatearMonto } from '../comun/formato';
import { VisorDeComprobante } from './VisorDeComprobante';

interface PropsComunes {
  actividadId: string;
  opciones: OpcionesFinanzas;
  bloqueado: boolean;
  alEditar: () => void;
  alEliminar: () => void;
  alCerrar: () => void;
}

/** CU34 A1: detalle de un gasto, con la parte de cada uno y la de sus invitados. */
export function DetalleDeGasto({ gasto, ...comunes }: PropsComunes & { gasto: Gasto }) {
  const { opciones } = comunes;
  const esMio = gasto.registradoPorId === opciones.participacionActualId;
  return (
    <Ventana titulo={gasto.concepto} alCerrar={comunes.alCerrar}>
      <div className="detalle-movimiento ventana__cuerpo ventana__cuerpo--alto">
        <p className="detalle-movimiento__monto">{formatearMonto(gasto.montoCentesimos)}</p>
        <p className="texto-suave">
          {textoDeQuienPago(gasto, opciones)} · {formatearDiaYMes(gasto.fechaRegistro)}
        </p>
        <h3>{textoDelReparto(gasto)}</h3>
        <ul className="detalle-movimiento__partes">
          {agruparPartes(gasto.partes, opciones).map((parte) => {
            const nombre = nombreCompleto(opciones, parte.participacionId);
            return (
              <li key={parte.participacionId}>
                <Avatar nombre={nombre} fotoUrl={null} tamano={38} />
                <span>
                  <strong>{esPropia(opciones, parte.participacionId) ? 'Vos' : nombre}</strong>
                  {parte.detalle && <small>{parte.detalle}</small>}
                </span>
                <strong>{formatearMonto(parte.montoCentesimos)}</strong>
              </li>
            );
          })}
        </ul>
        {/* CU24 RN11: con alguien que ya salió no se elimina, porque reabriría su cuenta */}
        <PieDelDetalle
          {...comunes}
          comprobante={gasto.comprobante}
          puedeEditar={esMio && opciones.puedeEscribir}
          puedeEliminar={esMio && opciones.puedeEscribir && !gasto.cerrado}
        >
          {gasto.cerrado && (
            <p className="texto-suave">Alguien de este gasto ya salió de la actividad: los montos quedan como están.</p>
          )}
          {!esMio && <p className="texto-suave">Solo quien lo cargó puede cambiarlo.</p>}
        </PieDelDetalle>
      </div>
    </Ventana>
  );
}

/** CU34 A2: detalle de un pago propio. */
export function DetalleDePago({ pago, ...comunes }: PropsComunes & { pago: Pago }) {
  const { opciones } = comunes;
  const esMio = pago.registradoPorId === opciones.participacionActualId;
  const puedeCambiar = esMio && opciones.puedePagar && !pago.cerrado;
  return (
    <Ventana titulo={describirMovimiento({ tipo: 'pago', pago }, opciones).titulo} alCerrar={comunes.alCerrar}>
      <div className="detalle-movimiento ventana__cuerpo ventana__cuerpo--alto">
        <p className="detalle-movimiento__monto">{formatearMonto(pago.montoCentesimos)}</p>
        <p className="texto-suave">{formatearDiaYMes(pago.fechaRegistro)} · Solo lo ven ustedes dos</p>
        <PieDelDetalle {...comunes} comprobante={pago.comprobante} puedeEditar={puedeCambiar} puedeEliminar={puedeCambiar}>
          {!esMio && <p className="texto-suave">Solo quien lo cargó puede cambiarlo.</p>}
        </PieDelDetalle>
      </div>
    </Ventana>
  );
}

interface PropsPie extends PropsComunes {
  comprobante: Comprobante | null;
  puedeEditar: boolean;
  puedeEliminar: boolean;
  children: ReactNode;
}

function PieDelDetalle({
  actividadId,
  comprobante,
  puedeEditar,
  puedeEliminar,
  bloqueado,
  alEditar,
  alEliminar,
  children,
}: PropsPie) {
  const [viendoComprobante, setViendoComprobante] = useState(false);
  return (
    <>
      {comprobante && (
        <button type="button" className="detalle-movimiento__comprobante" onClick={() => setViendoComprobante(true)}>
          <IconoComprobante />
          Ver comprobante
          <span aria-hidden="true">›</span>
        </button>
      )}
      {children}
      {(puedeEditar || puedeEliminar) && (
        <div className="detalle-movimiento__acciones">
          {puedeEditar && (
            <button type="button" className="boton-secundario" disabled={bloqueado} onClick={alEditar}>
              Editar
            </button>
          )}
          {puedeEliminar && (
            <button
              type="button"
              className="boton-secundario boton-secundario--peligro"
              disabled={bloqueado}
              onClick={alEliminar}
            >
              Eliminar
            </button>
          )}
        </div>
      )}
      {viendoComprobante && comprobante && (
        <VisorDeComprobante actividadId={actividadId} comprobante={comprobante} alCerrar={() => setViendoComprobante(false)} />
      )}
    </>
  );
}

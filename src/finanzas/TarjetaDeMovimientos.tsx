import type { Finanzas, Movimiento } from '../api/finanzas';
import { IconoComprobante, IconoMas, IconoPago, IconoRecalculo } from '../componentes/Iconos';
import { describirMovimiento, diaYMes, type VistaDeMovimiento } from '../comun/finanzas';
import { formatearFechaHora, formatearMonto } from '../comun/formato';

interface Props {
  finanzas: Finanzas;
  bloqueado: boolean;
  cargandoMas: boolean;
  alAgregar: () => void;
  alAbrir: (movimiento: Movimiento) => void;
  alVerMas: () => void;
}

/** CU34 paso 4: gastos, pagos propios y recálculos en una sola lista, del más nuevo al más viejo. */
export function TarjetaDeMovimientos({ finanzas, bloqueado, cargandoMas, alAgregar, alAbrir, alVerMas }: Props) {
  const { opciones, movimientos } = finanzas;
  return (
    <section className="tarjeta movimientos" aria-labelledby="titulo-movimientos">
      <header className="movimientos__cabecera">
        <div>
          <h2 id="titulo-movimientos">Movimientos</h2>
          <p className="texto-suave">
            Se gastó {formatearMonto(finanzas.totalGastadoCentesimos)} · tu parte es {formatearMonto(finanzas.miParteCentesimos)}
          </p>
        </div>
        {opciones.puedeEscribir && (
          <button type="button" className="boton boton-con-icono" disabled={bloqueado} onClick={alAgregar}>
            <IconoMas />
            Agregar gasto
          </button>
        )}
      </header>
      {movimientos.length === 0 && (
        <p className="movimientos__vacio">
          {opciones.puedeEscribir
            ? 'Todavía no hay gastos. Agregá el primero y lo dividimos entre todos.'
            : 'No hay gastos registrados en esta actividad.'}
        </p>
      )}
      <ul className="movimientos__lista">
        {movimientos.map((movimiento) => {
          const vista = describirMovimiento(movimiento, opciones);
          return (
            <li key={vista.clave}>
              {movimiento.tipo === 'recalculo' ? (
                <div className="movimiento">
                  <ContenidoDelMovimiento tipo="recalculo" vista={vista} />
                </div>
              ) : (
                <button type="button" className="movimiento movimiento--boton" onClick={() => alAbrir(movimiento)}>
                  <ContenidoDelMovimiento tipo={movimiento.tipo} vista={vista} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {finanzas.siguienteCursor && (
        <button type="button" className="boton-secundario" disabled={cargandoMas} onClick={alVerMas}>
          {cargandoMas ? 'Cargando…' : 'Ver más movimientos'}
        </button>
      )}
      {/* CU34 RN8: los pagos se conservan seis meses desde el archivo */}
      {opciones.historialVencido && (
        <p className="texto-suave">Los pagos ya no se muestran: venció el plazo para conservarlos.</p>
      )}
      {opciones.historialHasta && !opciones.historialVencido && (
        <p className="texto-suave">Tus pagos se pueden consultar hasta el {formatearFechaHora(opciones.historialHasta)}.</p>
      )}
    </section>
  );
}

function ContenidoDelMovimiento({ tipo, vista }: { tipo: Movimiento['tipo']; vista: VistaDeMovimiento }) {
  return (
    <>
      <MarcaDelMovimiento tipo={tipo} fecha={vista.fecha} />
      <span className="movimiento__texto">
        <span className="movimiento__titulo">
          {vista.titulo}
          {vista.tieneComprobante && (
            <span className="movimiento__clip" role="img" aria-label="Con comprobante">
              <IconoComprobante tamano={15} />
            </span>
          )}
        </span>
        <span className="movimiento__detalle">{vista.detalle}</span>
      </span>
      {vista.importe && (
        <span className="movimiento__importe">
          <span className="movimiento__detalle">{vista.importe.etiqueta}</span>
          <span className={`tono-${vista.importe.tono}`}>{formatearMonto(vista.importe.montoCentesimos)}</span>
        </span>
      )}
    </>
  );
}

function MarcaDelMovimiento({ tipo, fecha }: { tipo: Movimiento['tipo']; fecha: string }) {
  if (tipo === 'pago') {
    return (
      <span className="movimiento__marca movimiento__marca--pago">
        <IconoPago />
      </span>
    );
  }
  if (tipo === 'recalculo') {
    return (
      <span className="movimiento__marca">
        <IconoRecalculo />
      </span>
    );
  }
  const { dia, mes } = diaYMes(fecha);
  return (
    <span className="movimiento__marca">
      <strong>{dia}</strong>
      <small>{mes}</small>
    </span>
  );
}

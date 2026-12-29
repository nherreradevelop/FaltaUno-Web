import { useState } from 'react';
import type { Finanzas, OpcionesFinanzas } from '../api/finanzas';
import type { Balance } from '../api/gastos';
import { Avatar } from '../componentes/Avatar';
import {
  nombreCompleto,
  nombreCorto,
  resumirSaldos,
  textoDeInvitadosEnDeuda,
  tituloDelTotal,
  tonoDelSaldo,
  type SaldoConPersona,
} from '../comun/finanzas';
import { formatearMonto } from '../comun/formato';

interface Props {
  finanzas: Finanzas;
  bloqueado: boolean;
  alPagar: (balance: Balance) => void;
}

/** CU34 paso 5: cuánto le deben o debe en total, y con quién. Desde cada persona se registra un pago (CU26). */
export function TarjetaDeSaldos({ finanzas, bloqueado, alPagar }: Props) {
  const { opciones } = finanzas;
  const { totalCentesimos, propios, ajenos } = resumirSaldos(finanzas.balances, opciones.participacionActualId);
  const [verAjenos, setVerAjenos] = useState(false);
  return (
    <section className="tarjeta saldos" aria-label="Saldos">
      <div>
        <p className="saldos__titulo">{tituloDelTotal(totalCentesimos)}</p>
        <p className={`saldos__total tono-${tonoDelSaldo(totalCentesimos)}`}>{formatearMonto(Math.abs(totalCentesimos))}</p>
      </div>
      {propios.length > 0 && (
        <ul className="saldos__lista">
          {propios.map((saldo) => (
            <li key={saldo.participacionId}>
              <FilaDeSaldo saldo={saldo} opciones={opciones}>
                {opciones.puedePagar && (
                  <button
                    type="button"
                    className="boton-secundario"
                    disabled={bloqueado}
                    aria-label={`${saldo.debo ? 'Ya le pagué a' : 'Ya me pagó'} ${nombreCorto(opciones, saldo.participacionId)}`}
                    onClick={() => alPagar(saldo.balance)}
                  >
                    {saldo.debo ? 'Ya pagué' : 'Ya cobré'}
                  </button>
                )}
              </FilaDeSaldo>
            </li>
          ))}
        </ul>
      )}
      {propios.length === 0 && <p className="texto-suave">No tenés cuentas pendientes con nadie.</p>}
      {ajenos.length > 0 && (
        <>
          <button type="button" className="boton-enlace" aria-expanded={verAjenos} onClick={() => setVerAjenos(!verAjenos)}>
            {verAjenos ? 'Ocultar saldos entre los demás' : 'Ver saldos entre los demás'}
          </button>
          {verAjenos && (
            <ul className="saldos__ajenos">
              {ajenos.map((balance) => (
                <li key={`${balance.deudorId}:${balance.acreedorId}`}>
                  <span>
                    {nombreCorto(opciones, balance.deudorId)} le debe a {nombreCorto(opciones, balance.acreedorId)}
                    <TextoDeInvitados balance={balance} opciones={opciones} />
                  </span>
                  <strong>{formatearMonto(balance.montoCentesimos)}</strong>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

interface PropsFila {
  saldo: SaldoConPersona;
  opciones: OpcionesFinanzas;
  children: React.ReactNode;
}

function FilaDeSaldo({ saldo, opciones, children }: PropsFila) {
  return (
    <div className="saldo">
      <Avatar nombre={nombreCompleto(opciones, saldo.participacionId)} fotoUrl={null} tamano={38} />
      <span className="saldo__texto">
        <strong>{nombreCorto(opciones, saldo.participacionId)}</strong>
        <span>
          {saldo.debo ? 'Le debés' : 'Te debe'}{' '}
          <span className={saldo.debo ? 'tono-contra' : 'tono-favor'}>{formatearMonto(saldo.montoCentesimos)}</span>
        </span>
        <TextoDeInvitados balance={saldo.balance} opciones={opciones} />
      </span>
      {children}
    </div>
  );
}

function TextoDeInvitados({ balance, opciones }: { balance: Balance; opciones: OpcionesFinanzas }) {
  const texto = textoDeInvitadosEnDeuda(balance, opciones);
  return texto && <small>{texto}</small>;
}

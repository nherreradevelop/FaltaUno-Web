import { useState, type FormEvent } from 'react';
import type { OpcionesFinanzas } from '../api/finanzas';
import type { Balance, Comprobante } from '../api/gastos';
import type { DatosPago, Pago } from '../api/pagos';
import { Boton } from '../componentes/Boton';
import { Ventana } from '../componentes/Ventana';
import { esPropia, nombreCorto } from '../comun/finanzas';
import { formatearMonto } from '../comun/formato';
import { leerMontoGasto, montoEditable } from '../comun/gastos';
import { maximoParaPago, validarMontoPago } from '../comun/pagos';
import type { EstadoOperacion } from '../hooks/useOperacion';
import { AvisoDeOperacion } from './AvisoDeOperacion';
import { CampoComprobante } from './CampoComprobante';
import { CampoMonto } from './CampoMonto';

interface Props {
  actividadId: string;
  /** null para uno nuevo (CU26); si no, el detalle con su máximo. */
  pago: Pago | null;
  /** La deuda que se paga; null al editar. */
  balance: Balance | null;
  opciones: OpcionesFinanzas;
  operacion: EstadoOperacion;
  alGuardar: (datos: DatosPago) => Promise<boolean>;
  alRevisar: () => void;
  alCerrar: () => void;
}

/** CU26 y edición de un pago (CU24): monto total o parcial y comprobante. */
export function FormularioPago({ actividadId, pago, balance, opciones, operacion, alGuardar, alRevisar, alCerrar }: Props) {
  const pagadorId = pago?.pagadorId ?? balance?.deudorId ?? '';
  const receptorId = pago?.receptorId ?? balance?.acreedorId ?? '';
  const pagoYo = esPropia(opciones, pagadorId);
  const otraPersona = nombreCorto(opciones, pagoYo ? receptorId : pagadorId);
  const maximo = maximoParaPago(pago, balance);

  const [monto, setMonto] = useState(() => montoEditable(pago?.montoCentesimos ?? maximo)); // FP4: sugiere el total
  const [comprobante, setComprobante] = useState<Comprobante | null>(pago?.comprobante ?? null);
  const [subiendo, setSubiendo] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const montoCentesimos = leerMontoGasto(monto);
  const problemaDelMonto = validarMontoPago(montoCentesimos, maximo);
  const exigeComprobante = opciones.comprobanteObligatorio && (pago === null || pago.comprobante !== null);
  const faltaComprobante = exigeComprobante && comprobante === null;
  const bloqueado = operacion.ocupado || operacion.estaPendiente;

  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    setEnviado(true);
    if (montoCentesimos === null || problemaDelMonto || faltaComprobante) return;
    if (await alGuardar({ montoCentesimos, pagadorId, receptorId, comprobanteId: comprobante?.id ?? null })) alCerrar();
  }

  const titulo = pagoYo ? `¿Cuánto le pagaste a ${otraPersona}?` : `¿Cuánto te pagó ${otraPersona}?`;
  const deuda = `${pagoYo ? 'Le debés' : 'Te debe'} ${formatearMonto(maximo)}. Podés registrar una parte.`;
  return (
    <Ventana titulo={titulo} alCerrar={alCerrar} cierraAlTocarAfuera={false}>
      <form className="finanzas-formulario ventana__cuerpo ventana__cuerpo--alto" onSubmit={guardar} noValidate>
        <AvisoDeOperacion operacion={operacion} alConfirmar={alCerrar} />
        {operacion.codigo === 'PAGO_MODIFICADO' && (
          <button type="button" className="boton-secundario" onClick={alRevisar}>
            Cargar versión actual
          </button>
        )}
        <fieldset className="finanzas-formulario__campos" disabled={bloqueado}>
          <CampoMonto
            id="pago-monto"
            etiqueta="Monto pagado"
            valor={monto}
            ayuda={deuda}
            error={operacion.campos.montoCentesimos ?? (enviado ? (problemaDelMonto ?? undefined) : undefined)}
            alCambiar={setMonto}
          />
          <CampoComprobante
            actividadId={actividadId}
            valor={comprobante}
            obligatorio={exigeComprobante}
            deshabilitado={bloqueado}
            error={
              operacion.campos.comprobanteId ??
              (enviado && faltaComprobante ? 'Sumá el comprobante: esta actividad lo pide.' : undefined)
            }
            alSubir={setSubiendo}
            alCambiar={setComprobante}
          />
        </fieldset>
        <Boton type="submit" cargando={operacion.ocupado} textoCargando="Guardando…" disabled={bloqueado || subiendo}>
          {pago ? 'Guardar cambios' : 'Guardar pago'}
        </Boton>
        <p className="texto-suave finanzas-formulario__pie">La plata se la pasan ustedes, como siempre. Acá queda anotado.</p>
      </form>
    </Ventana>
  );
}

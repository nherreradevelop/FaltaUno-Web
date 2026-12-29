import { useState, type FormEvent } from 'react';
import type { OpcionesFinanzas } from '../api/finanzas';
import type { Comprobante, DatosGasto, Gasto, PersonaGasto } from '../api/gastos';
import { Boton } from '../componentes/Boton';
import { Campo } from '../componentes/Campo';
import { Ventana } from '../componentes/Ventana';
import { avisoDeRecalculo, describirReparto, esPropia, ordenarPersonas } from '../comun/finanzas';
import {
  datosDelFormulario,
  formularioDeGasto,
  formularioDeGastoNuevo,
  leerMontoGasto,
  nombrePersona,
  previsualizarReparto,
  validarFormularioGasto,
  type FormularioGasto as DatosDelFormulario,
} from '../comun/gastos';
import type { EstadoOperacion } from '../hooks/useOperacion';
import { AvisoDeOperacion } from './AvisoDeOperacion';
import { CampoComprobante } from './CampoComprobante';
import { CampoMonto } from './CampoMonto';

interface Props {
  actividadId: string;
  /** null para uno nuevo (CU23). */
  gasto: Gasto | null;
  opciones: OpcionesFinanzas;
  operacion: EstadoOperacion;
  alGuardar: (datos: DatosGasto) => Promise<boolean>;
  /** Trae los datos actuales si otra persona lo cambió (CU24 E3). */
  alRevisar: () => void;
  alCerrar: () => void;
}

/** CU23 y CU24. El borrador se conserva ante errores; el reparto que se muestra lo vuelve a calcular la API. */
export function FormularioGasto({ actividadId, gasto, opciones, operacion, alGuardar, alRevisar, alCerrar }: Props) {
  const { comprobanteObligatorio } = opciones;
  const personas = ordenarPersonas(opciones);
  const [formulario, setFormulario] = useState<DatosDelFormulario>(() =>
    gasto ? formularioDeGasto(gasto) : formularioDeGastoNuevo(personas, opciones.participacionActualId),
  );
  const [comprobante, setComprobante] = useState<Comprobante | null>(gasto?.comprobante ?? null);
  const [subiendo, setSubiendo] = useState(false);
  const [visitados, setVisitados] = useState<Record<string, boolean>>({});
  const [enviado, setEnviado] = useState(false);

  const estaCerrado = gasto?.cerrado ?? false;
  // CU24 RN10: a un gasto que ya existía sin comprobante no se le pide
  const exigeComprobante = comprobanteObligatorio && (gasto === null || gasto.comprobante !== null);
  const errores = validarFormularioGasto(formulario, exigeComprobante);
  const error = (campo: string) => operacion.campos[campo] ?? (enviado || visitados[campo] ? errores[campo] : undefined);
  const bloqueado = operacion.ocupado || operacion.estaPendiente;

  function cambiar(cambios: Partial<DatosDelFormulario>) {
    setFormulario((actual) => ({ ...actual, ...cambios }));
  }
  function visitar(campo: string) {
    setVisitados((actual) => ({ ...actual, [campo]: true }));
  }
  function alternarPersona(id: string) {
    const estaElegida = formulario.participantes.includes(id);
    cambiar({
      participantes: estaElegida
        ? formulario.participantes.filter((elegida) => elegida !== id)
        : [...formulario.participantes, id],
    });
    visitar('participantes');
  }
  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    setEnviado(true);
    if (Object.keys(errores).length > 0) return;
    if (await alGuardar(datosDelFormulario(formulario))) alCerrar();
  }

  return (
    <Ventana titulo={gasto ? 'Editar gasto' : 'Nuevo gasto'} alCerrar={alCerrar} cierraAlTocarAfuera={false}>
      <form className="finanzas-formulario ventana__cuerpo ventana__cuerpo--alto" onSubmit={guardar} noValidate>
        <AvisoDeOperacion operacion={operacion} alConfirmar={alCerrar} />
        {operacion.codigo === 'GASTO_MODIFICADO' && (
          <button type="button" className="boton-secundario" onClick={alRevisar}>
            Cargar versión actual
          </button>
        )}
        {estaCerrado && (
          <p className="aviso-info">
            Alguien de este gasto ya salió de la actividad: solo podés cambiar en qué se gastó y el comprobante.
          </p>
        )}
        <fieldset className="finanzas-formulario__campos" disabled={bloqueado}>
          <CampoMonto
            id="gasto-monto"
            etiqueta="Monto total del gasto"
            valor={formulario.monto}
            error={error('montoCentesimos')}
            soloLectura={estaCerrado}
            alCambiar={(monto) => cambiar({ monto })}
            alSalir={() => formulario.monto && visitar('montoCentesimos')}
          />
          <Campo
            id="gasto-concepto"
            etiqueta="¿En qué se gastó?"
            value={formulario.concepto}
            maxLength={150}
            error={error('concepto')}
            onChange={(evento) => cambiar({ concepto: evento.target.value })}
            onBlur={() => visitar('concepto')}
          />
          {!estaCerrado && (
            <>
              <div className="finanzas-formulario__renglon">
                <label htmlFor="gasto-pagador">Pagó</label>
                <select
                  id="gasto-pagador"
                  className="selector-pildora"
                  value={formulario.pagadorId}
                  onChange={(evento) => cambiar({ pagadorId: evento.target.value })}
                >
                  {personas.map((persona) => (
                    <option key={persona.id} value={persona.id}>
                      {nombreEnElFormulario(persona, opciones)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="finanzas-formulario__renglon">
                <label htmlFor="gasto-reparto">Se divide entre</label>
                <select
                  id="gasto-reparto"
                  className="selector-pildora"
                  value={formulario.paraTodos ? 'todos' : 'elegir'}
                  onChange={(evento) => cambiar({ paraTodos: evento.target.value === 'todos' })}
                >
                  <option value="todos">Todos ({personas.length})</option>
                  <option value="elegir">Elegir personas</option>
                </select>
              </div>
              {!formulario.paraTodos && (
                <fieldset className="finanzas-formulario__personas">
                  <legend className="sr-only">Entre quiénes se divide</legend>
                  {personas.map((persona) => (
                    <label key={persona.id} className="actividad-check">
                      <input
                        type="checkbox"
                        checked={formulario.participantes.includes(persona.id)}
                        onChange={() => alternarPersona(persona.id)}
                      />
                      {nombreEnElFormulario(persona, opciones)}
                    </label>
                  ))}
                </fieldset>
              )}
              {error('participantes') && (
                <p className="campo__error" role="alert">
                  {error('participantes')}
                </p>
              )}
              <VistaPreviaDelReparto formulario={formulario} opciones={opciones} />
            </>
          )}
          <CampoComprobante
            actividadId={actividadId}
            valor={comprobante}
            obligatorio={exigeComprobante}
            deshabilitado={bloqueado}
            error={error('comprobanteId')}
            alSubir={setSubiendo}
            alCambiar={(nuevo) => {
              setComprobante(nuevo);
              cambiar({ comprobanteId: nuevo?.id ?? null });
            }}
          />
        </fieldset>
        <Boton type="submit" cargando={operacion.ocupado} textoCargando="Guardando…" disabled={bloqueado || subiendo}>
          {gasto ? 'Guardar cambios' : 'Guardar gasto'}
        </Boton>
      </form>
    </Ventana>
  );
}

/** CU23 paso 6: cuánto le toca a cada uno, y quién paga también por sus invitados (RN4). */
function VistaPreviaDelReparto({ formulario, opciones }: { formulario: DatosDelFormulario; opciones: OpcionesFinanzas }) {
  const elegidas = formulario.paraTodos ? opciones.personas.map((persona) => persona.id) : formulario.participantes;
  const partes = previsualizarReparto(leerMontoGasto(formulario.monto), elegidas, opciones.personas);
  const reparto = describirReparto(partes, opciones);
  if (reparto === null) return null;
  return (
    <div className="finanzas-formulario__reparto" role="status">
      <strong>{reparto.porPersona}</strong>
      {reparto.notas.map((nota) => (
        <p key={nota}>{nota}</p>
      ))}
      {formulario.paraTodos && <p className="texto-suave">{avisoDeRecalculo(opciones.estado)}</p>}
    </div>
  );
}

function nombreEnElFormulario(persona: PersonaGasto, opciones: OpcionesFinanzas): string {
  const soyYo = persona.invitadoId === null && esPropia(opciones, persona.participacionId);
  return soyYo ? 'Vos' : nombrePersona(opciones.personas, persona.id);
}

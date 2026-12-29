import type { DatosGasto, Gasto, ParteGasto, PersonaGasto } from '../api/gastos';

export interface FormularioGasto {
  concepto: string;
  monto: string;
  pagadorId: string;
  /** CU23 RN8: "Todos los participantes"; con false se usan los elegidos. */
  paraTodos: boolean;
  participantes: string[];
  comprobanteId: string | null;
}

/** Formato local, sin convertir el texto monetario a punto flotante. */
export function leerMontoGasto(texto: string): number | null {
  const limpio = texto.trim();
  if (!/^\d{1,10}([,.]\d{1,2})?$/.test(limpio)) return null;
  const [entero, decimales = ''] = limpio.split(/[,.]/);
  const monto = Number(entero) * 100 + Number(decimales.padEnd(2, '0'));
  return monto > 0 && monto <= 999_999_999_999 ? monto : null;
}

/** CU24 paso 3: los datos guardados, listos para corregir. */
export function formularioDeGasto(gasto: Gasto): FormularioGasto {
  return {
    concepto: gasto.concepto,
    monto: montoEditable(gasto.montoCentesimos),
    pagadorId: gasto.pagadorId,
    paraTodos: gasto.paraTodos,
    participantes: gasto.partes.map((parte) => parte.personaId),
    comprobanteId: gasto.comprobante?.id ?? null,
  };
}

/** "1500" o "450,50", como lo escribiría el usuario. */
export function montoEditable(centesimos: number): string {
  const pesos = Math.trunc(centesimos / 100);
  const resto = centesimos % 100;
  return resto === 0 ? `${pesos}` : `${pesos},${String(resto).padStart(2, '0')}`;
}

/**
 * Gasto nuevo con valores sugeridos, que el usuario puede cambiar antes de registrar:
 * pagó quien lo está cargando y se reparte entre todos (CU23 RN8).
 */
export function formularioDeGastoNuevo(personas: PersonaGasto[], participacionActualId: string): FormularioGasto {
  // La persona del usuario actual es su participación, no la de un invitado suyo
  const yo = personas.find((persona) => persona.participacionId === participacionActualId && persona.invitadoId === null);
  return {
    concepto: '',
    monto: '',
    pagadorId: yo?.id ?? '',
    paraTodos: true,
    participantes: personas.map((persona) => persona.id),
    comprobanteId: null,
  };
}

export function validarFormularioGasto(formulario: FormularioGasto, comprobanteObligatorio: boolean): Record<string, string> {
  const errores: Record<string, string> = {};
  if (!formulario.concepto.trim() || formulario.concepto.trim().length > 150)
    errores.concepto = 'Contá en qué se gastó, en hasta 150 caracteres.';
  if (leerMontoGasto(formulario.monto) === null)
    errores.montoCentesimos = 'Ingresá un monto mayor que cero, con hasta dos decimales.';
  if (!formulario.pagadorId) errores.pagadorId = 'Indicá quién pagó.';
  if (!formulario.paraTodos && !formulario.participantes.length) errores.participantes = 'Elegí al menos una persona.';
  if (comprobanteObligatorio && !formulario.comprobanteId) errores.comprobanteId = 'Sumá el comprobante: esta actividad lo pide.'; // RN11
  return errores;
}

export function datosDelFormulario(formulario: FormularioGasto): DatosGasto {
  return {
    concepto: formulario.concepto.trim(),
    montoCentesimos: leerMontoGasto(formulario.monto)!,
    pagadorId: formulario.pagadorId,
    paraTodos: formulario.paraTodos,
    participantes: formulario.paraTodos ? [] : [...formulario.participantes],
    comprobanteId: formulario.comprobanteId,
  };
}

/** Previsualización de D1. La API vuelve a calcular las partes antes de guardarlas. */
export function previsualizarReparto(monto: number | null, participantes: string[], personas: PersonaGasto[]): ParteGasto[] {
  if (!monto || !participantes.length) return [];
  return [...participantes].sort().map((id, indice) => ({
    personaId: id,
    participacionId: personas.find((p) => p.id === id)?.participacionId ?? '',
    montoCentesimos: Math.floor(monto / participantes.length) + (indice < monto % participantes.length ? 1 : 0),
  }));
}

export function nombrePersona(personas: PersonaGasto[], id: string): string {
  const persona = personas.find((p) => p.id === id);
  if (!persona) return 'Participante';
  return persona.invitadoId ? `${persona.nombre} (invitado de ${persona.responsable})` : persona.nombre;
}

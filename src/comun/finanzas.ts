import type { Finanzas, Movimiento, OpcionesFinanzas, Recalculo } from '../api/finanzas';
import type { Balance, Gasto, ParteGasto, PersonaGasto } from '../api/gastos';
import type { Pago } from '../api/pagos';
import { formatearMonto, ZONA_HORARIA } from './formato';

// Mismo archivo en web/src/comun y mobile/src/comun: qué dice cada movimiento y cada saldo, sin depender de la pantalla.

/** Quién mira y entre quiénes: alcanza para nombrar a cualquier persona de la actividad. */
export type ContextoFinanzas = Pick<OpcionesFinanzas, 'personas' | 'personasQueSalieron' | 'participacionActualId'>;

/** A favor o en contra de quien mira. Siempre acompaña a un texto: el color no es la única señal. */
export type Tono = 'favor' | 'contra' | 'neutro';

export function buscarPersona(contexto: ContextoFinanzas, personaId: string): PersonaGasto | undefined {
  const esLaBuscada = (persona: PersonaGasto) => persona.id === personaId;
  return contexto.personas.find(esLaBuscada) ?? contexto.personasQueSalieron.find(esLaBuscada);
}

export function esPropia(contexto: ContextoFinanzas, participacionId: string): boolean {
  return participacionId === contexto.participacionActualId;
}

/** Nombre completo de quien participa, para avatares y listas. */
export function nombreCompleto(contexto: ContextoFinanzas, participacionId: string): string {
  return buscarPersona(contexto, `p:${participacionId}`)?.nombre ?? 'Alguien';
}

/** "Camila"; con el nombre completo si hay otra Camila en la actividad. */
export function nombreCorto(contexto: ContextoFinanzas, participacionId: string): string {
  const completo = nombreCompleto(contexto, participacionId);
  const primerNombre = completo.split(' ')[0];
  const homonimos = contexto.personas.filter(
    (persona) => persona.invitadoId === null && persona.nombre.split(' ')[0] === primerNombre,
  );
  return homonimos.length > 1 ? completo : primerNombre;
}

/** Para elegir personas: primero quien mira y, debajo de cada participante, sus invitados. */
export function ordenarPersonas(contexto: ContextoFinanzas): PersonaGasto[] {
  const claveDeOrden = (persona: PersonaGasto) => {
    const grupo = esPropia(contexto, persona.participacionId) ? '0' : '1';
    const lugar = persona.invitadoId === null ? '0' : '1';
    return `${grupo}${persona.responsable}${persona.participacionId}${lugar}${persona.nombre}`;
  };
  return [...contexto.personas].sort((a, b) => claveDeOrden(a).localeCompare(claveDeOrden(b), 'es'));
}

/** "Tomás", "Tomás y Ana", "Tomás, Ana y Luis". */
export function unirNombres(nombres: string[]): string {
  if (nombres.length <= 1) return nombres[0] ?? '';
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

/** "Tomás, su invitado" · "Tomás y Ana, tus invitados". */
export function textoDeInvitados(nombres: string[], sonPropios: boolean): string {
  const posesivo = sonPropios ? 'tu' : 'su';
  const calificacion = nombres.length === 1 ? `${posesivo} invitado` : `${posesivo}s invitados`;
  return `${unirNombres(nombres)}, ${calificacion}`;
}

/* --- Saldos (CU34 paso 5) --- */

export interface SaldoConPersona {
  balance: Balance;
  participacionId: string;
  montoCentesimos: number;
  /** true: quien mira le debe a esta persona. */
  debo: boolean;
}
export interface ResumenDeSaldos {
  /** Positivo: le deben en total. Negativo: debe. */
  totalCentesimos: number;
  propios: SaldoConPersona[];
  ajenos: Balance[];
}

export function resumirSaldos(balances: Balance[], participacionActualId: string): ResumenDeSaldos {
  const propios: SaldoConPersona[] = [];
  const ajenos: Balance[] = [];
  for (const balance of balances) {
    const debo = balance.deudorId === participacionActualId;
    const meDeben = balance.acreedorId === participacionActualId;
    if (!debo && !meDeben) {
      ajenos.push(balance);
      continue;
    }
    const participacionId = debo ? balance.acreedorId : balance.deudorId;
    propios.push({ balance, participacionId, montoCentesimos: balance.montoCentesimos, debo });
  }
  const totalCentesimos = propios.reduce(
    (total, saldo) => total + (saldo.debo ? -saldo.montoCentesimos : saldo.montoCentesimos),
    0,
  );
  return { totalCentesimos, propios, ajenos };
}

export function tonoDelSaldo(totalCentesimos: number): Tono {
  if (totalCentesimos > 0) return 'favor';
  if (totalCentesimos < 0) return 'contra';
  return 'neutro';
}

/** Resumen de una línea para la pestaña y los accesos: "Te deben $ 700". */
export function textoDeSaldo(finanzas: Finanzas): { texto: string; tono: Tono } {
  const { totalCentesimos, propios } = resumirSaldos(finanzas.balances, finanzas.opciones.participacionActualId);
  const tono = tonoDelSaldo(totalCentesimos);
  if (tono === 'favor') return { texto: `Te deben ${formatearMonto(totalCentesimos)}`, tono };
  if (tono === 'contra') return { texto: `Debés ${formatearMonto(-totalCentesimos)}`, tono };
  if (propios.length > 0) return { texto: 'Tenés saldos abiertos', tono }; // se compensan, pero con distintas personas
  if (finanzas.totalGastadoCentesimos === 0) return { texto: 'Sin gastos', tono };
  return { texto: 'Estás al día', tono };
}

/** Encabezado de la tarjeta de saldos. */
export function tituloDelTotal(totalCentesimos: number): string {
  if (totalCentesimos > 0) return 'En total te deben';
  if (totalCentesimos < 0) return 'En total debés';
  return 'Estás en cero';
}

/** CU34 RN3: "Incluye a Tomás, su invitado"; null si la deuda no incluye invitados. */
export function textoDeInvitadosEnDeuda(balance: Balance, contexto: ContextoFinanzas): string | null {
  if (balance.invitados.length === 0) return null;
  return `Incluye a ${textoDeInvitados(balance.invitados, esPropia(contexto, balance.deudorId))}`;
}

/* --- Movimientos (CU34 paso 4) --- */

export interface VistaDeMovimiento {
  clave: string;
  fecha: string;
  titulo: string;
  detalle: string;
  /** null si a quien mira no le cambia nada. */
  importe: { etiqueta: string; montoCentesimos: number; tono: Tono } | null;
  tieneComprobante: boolean;
}

export function describirMovimiento(movimiento: Movimiento, contexto: ContextoFinanzas): VistaDeMovimiento {
  if (movimiento.tipo === 'gasto') return describirGasto(movimiento.gasto, contexto);
  if (movimiento.tipo === 'pago') return describirPago(movimiento.pago, contexto);
  return describirRecalculo(movimiento.recalculo, contexto);
}

/** Lo que le toca a quien mira, con sus invitados. */
export function parteDe(gasto: Gasto, participacionId: string): number {
  return gasto.partes
    .filter((parte) => parte.participacionId === participacionId)
    .reduce((total, parte) => total + parte.montoCentesimos, 0);
}

/** "Pagaste" · "Pagó Bruno" · "Pagó Tomás, tu invitado". */
export function textoDeQuienPago(gasto: Gasto, contexto: ContextoFinanzas): string {
  const pagador = buscarPersona(contexto, gasto.pagadorId);
  if (!pagador) return 'Pagó alguien que ya no está';
  const esPropio = esPropia(contexto, pagador.participacionId);
  if (pagador.invitadoId !== null) {
    if (esPropio) return `Pagó ${pagador.nombre}, tu invitado`;
    return `Pagó ${pagador.nombre}, invitado de ${nombreCorto(contexto, pagador.participacionId)}`;
  }
  return esPropio ? 'Pagaste' : `Pagó ${nombreCorto(contexto, pagador.participacionId)}`;
}

/** Título del reparto en el detalle de un gasto. */
export function textoDelReparto(gasto: Gasto): string {
  const cantidad = gasto.partes.length;
  if (gasto.paraTodos) return `Dividido entre todos los participantes (${cantidad})`;
  return cantidad === 1 ? 'Es de una sola persona' : `Dividido entre ${cantidad} personas`;
}

function describirGasto(gasto: Gasto, contexto: ContextoFinanzas): VistaDeMovimiento {
  const cantidad = gasto.partes.length;
  const reparto = cantidad === 1 ? 'para una persona' : `entre ${cantidad}`;
  return {
    clave: `gasto-${gasto.id}`,
    fecha: gasto.fechaRegistro,
    titulo: gasto.concepto,
    detalle: `${textoDeQuienPago(gasto, contexto)} ${formatearMonto(gasto.montoCentesimos)} · ${reparto}`,
    importe: importeDelGasto(gasto, contexto),
    tieneComprobante: gasto.comprobante !== null,
  };
}

function importeDelGasto(gasto: Gasto, contexto: ContextoFinanzas): VistaDeMovimiento['importe'] {
  const miParte = parteDe(gasto, contexto.participacionActualId);
  const pagador = buscarPersona(contexto, gasto.pagadorId);
  if (pagador && esPropia(contexto, pagador.participacionId)) {
    const parteDeLosDemas = gasto.montoCentesimos - miParte;
    if (parteDeLosDemas === 0) return { etiqueta: 'Es tuyo', montoCentesimos: miParte, tono: 'neutro' };
    return { etiqueta: 'Te deben', montoCentesimos: parteDeLosDemas, tono: 'favor' };
  }
  if (miParte === 0) return null;
  return { etiqueta: 'Te toca', montoCentesimos: miParte, tono: 'contra' };
}

/** CU34 RN7: solo llegan los pagos de quien mira. */
function describirPago(pago: Pago, contexto: ContextoFinanzas): VistaDeMovimiento {
  const pagueYo = esPropia(contexto, pago.pagadorId);
  const otraPersona = nombreCorto(contexto, pagueYo ? pago.receptorId : pago.pagadorId);
  return {
    clave: `pago-${pago.id}`,
    fecha: pago.fechaRegistro,
    titulo: pagueYo ? `Le pagaste a ${otraPersona}` : `${otraPersona} te pagó`,
    detalle: `${formatearDiaYMes(pago.fechaRegistro)} · Solo lo ven ustedes dos`,
    importe: { etiqueta: 'Pago', montoCentesimos: pago.montoCentesimos, tono: 'neutro' },
    tieneComprobante: pago.comprobante !== null,
  };
}

const QUE_HIZO: Record<Recalculo['motivo'], { propio: string; ajeno: string }> = {
  union: { propio: 'Te uniste', ajeno: 'se unió' },
  salida: { propio: 'Saliste', ajeno: 'salió' },
  remocion: { propio: 'Te removieron', ajeno: 'ya no participa' },
};

/** CU34 RN6: explica por qué cambiaron las partes. */
function describirRecalculo(recalculo: Recalculo, contexto: ContextoFinanzas): VistaDeMovimiento {
  const { propio, ajeno } = QUE_HIZO[recalculo.motivo];
  const quien = nombreCorto(contexto, recalculo.participacionId);
  const cantidad = recalculo.gastosAfectados;
  return {
    clave: `recalculo-${recalculo.id}`,
    fecha: recalculo.fecha,
    titulo: esPropia(contexto, recalculo.participacionId) ? propio : `${quien} ${ajeno}`,
    detalle: cantidad === 1 ? 'Se volvió a dividir 1 gasto de todos' : `Se volvieron a dividir ${cantidad} gastos de todos`,
    importe: null,
    tieneComprobante: false,
  };
}

/** Partes de un gasto juntadas por quien responde: su parte y la de sus invitados. */
export interface ParteAgrupada {
  participacionId: string;
  montoCentesimos: number;
  /** "Su parte $ 500 + Tomás, su invitado, $ 500"; null si es solo su parte. */
  detalle: string | null;
}

export function agruparPartes(partes: ParteGasto[], contexto: ContextoFinanzas): ParteAgrupada[] {
  const porResponsable = new Map<string, ParteGasto[]>();
  for (const parte of partes) {
    porResponsable.set(parte.participacionId, [...(porResponsable.get(parte.participacionId) ?? []), parte]);
  }
  const grupos = [...porResponsable].map(([participacionId, suyas]) => ({
    participacionId,
    montoCentesimos: suyas.reduce((total, parte) => total + parte.montoCentesimos, 0),
    detalle: detalleDeInvitados(suyas, contexto),
  }));
  // Primero quien mira; después, por nombre
  return grupos.sort((a, b) => {
    if (esPropia(contexto, a.participacionId)) return -1;
    if (esPropia(contexto, b.participacionId)) return 1;
    return nombreCompleto(contexto, a.participacionId).localeCompare(nombreCompleto(contexto, b.participacionId), 'es');
  });
}

function detalleDeInvitados(partes: ParteGasto[], contexto: ContextoFinanzas): string | null {
  const deInvitados = partes.filter((parte) => parte.personaId.startsWith('i:'));
  if (deInvitados.length === 0) return null;
  const sonPropios = esPropia(contexto, partes[0].participacionId);
  const posesivo = sonPropios ? 'tu' : 'su';
  const textos = deInvitados.map((parte) => {
    const nombre = buscarPersona(contexto, parte.personaId)?.nombre ?? 'Invitado';
    return `${nombre}, ${posesivo} invitado, ${formatearMonto(parte.montoCentesimos)}`;
  });
  const propia = partes.find((parte) => parte.personaId.startsWith('p:'));
  if (propia) textos.unshift(`${sonPropios ? 'Tu' : 'Su'} parte ${formatearMonto(propia.montoCentesimos)}`);
  return textos.join(' + ');
}

/* --- Reparto que se ve al cargar un gasto (CU23 paso 6) --- */

export interface VistaPreviaDelReparto {
  /** "$ 300 cada uno". */
  porPersona: string;
  /** CU23 RN4: quién paga también por sus invitados. */
  notas: string[];
}

export function describirReparto(partes: ParteGasto[], contexto: ContextoFinanzas): VistaPreviaDelReparto | null {
  if (partes.length === 0) return null;
  const montos = partes.map((parte) => parte.montoCentesimos);
  const mayor = Math.max(...montos);
  const menor = Math.min(...montos);
  const porPersona =
    mayor === menor ? `${formatearMonto(mayor)} cada uno` : `Entre ${formatearMonto(menor)} y ${formatearMonto(mayor)} cada uno`;
  return { porPersona, notas: notasDeInvitados(partes, contexto) };
}

function notasDeInvitados(partes: ParteGasto[], contexto: ContextoFinanzas): string[] {
  return agruparPartes(partes, contexto)
    .filter((grupo) => grupo.detalle !== null)
    .map((grupo) => {
      const suyas = partes.filter((parte) => parte.participacionId === grupo.participacionId);
      const invitados = suyas
        .filter((parte) => parte.personaId.startsWith('i:'))
        .map((parte) => buscarPersona(contexto, parte.personaId)?.nombre ?? 'Invitado');
      const sonPropios = esPropia(contexto, grupo.participacionId);
      const quien = sonPropios ? 'Vos pagás' : `${nombreCorto(contexto, grupo.participacionId)} paga`;
      const textoInvitados = textoDeInvitados(invitados, sonPropios);
      const incluyeSuParte = suyas.length > invitados.length;
      if (!incluyeSuParte) return `${quien} ${formatearMonto(grupo.montoCentesimos)} por ${textoInvitados}.`;
      return `${quien} ${formatearMonto(grupo.montoCentesimos)}: ${sonPropios ? 'tu' : 'su'} parte y la de ${textoInvitados}.`;
    });
}

/** CU23 RN8 y CU12 RN9: qué pasa con un gasto de todos si cambia quiénes participan. */
export function avisoDeRecalculo(estado: string): string {
  if (estado === 'programada') return 'Si alguien se une o sale, se vuelve a dividir solo.';
  return 'Si alguien se une, se vuelve a dividir solo.';
}

/* --- Fechas --- */

/** "20 dic". */
export function formatearDiaYMes(fechaIso: string): string {
  const { dia, mes } = diaYMes(fechaIso);
  return `${dia} ${mes}`;
}

/** Separados, para el recuadro de fecha de cada movimiento. */
export function diaYMes(fechaIso: string): { dia: string; mes: string } {
  const fecha = new Date(fechaIso);
  const mes = fecha.toLocaleDateString('es-UY', { month: 'short', timeZone: ZONA_HORARIA }).replace('.', '').toLowerCase();
  return { dia: fecha.toLocaleDateString('es-UY', { day: 'numeric', timeZone: ZONA_HORARIA }), mes };
}

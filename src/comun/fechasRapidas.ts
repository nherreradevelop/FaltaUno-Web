/**
 * Atajos de fecha de Explorar (Hoy, Mañana, Este finde). Solo completan el filtro "Entre fechas" (CU08 A2):
 * no agregan una regla nueva. Los días se cuentan en la hora de Uruguay, igual que la API.
 */
export type AtajoDeFecha = 'hoy' | 'manana' | 'finde';

export interface RangoDeFechas {
  /** AAAA-MM-DD */
  desde: string;
  /** AAAA-MM-DD */
  hasta: string;
}

const ZONA_HORARIA = 'America/Montevideo';
const UN_DIA_MS = 24 * 60 * 60 * 1000;

/** Fecha del calendario en Uruguay, como AAAA-MM-DD ("en-CA" ya da ese formato). */
function fechaEnUruguay(instante: Date): string {
  return instante.toLocaleDateString('en-CA', { timeZone: ZONA_HORARIA });
}

/** Día de la semana de una fecha AAAA-MM-DD: 0 domingo … 6 sábado. */
function diaDeLaSemana(fecha: string): number {
  return new Date(`${fecha}T12:00:00Z`).getUTCDay();
}

function sumarDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T12:00:00Z`) + dias * UN_DIA_MS).toISOString().slice(0, 10);
}

/**
 * Rango de cada atajo. "Este finde": de sábado a domingo; si hoy es sábado, desde hoy; si es domingo, solo hoy.
 */
export function rangoDelAtajo(atajo: AtajoDeFecha, ahora = new Date()): RangoDeFechas {
  const hoy = fechaEnUruguay(ahora);
  if (atajo === 'hoy') return { desde: hoy, hasta: hoy };
  if (atajo === 'manana') {
    const manana = sumarDias(hoy, 1);
    return { desde: manana, hasta: manana };
  }
  const dia = diaDeLaSemana(hoy);
  if (dia === 0) return { desde: hoy, hasta: hoy };
  const sabado = sumarDias(hoy, 6 - dia);
  return { desde: sabado, hasta: sumarDias(sabado, 1) };
}

/** Qué atajo coincide con el rango elegido, o null si no hay fechas o es un rango a medida. */
export function atajoDelRango(rango: RangoDeFechas, ahora = new Date()): AtajoDeFecha | null {
  const atajos: AtajoDeFecha[] = ['hoy', 'manana', 'finde'];
  for (const atajo of atajos) {
    const candidato = rangoDelAtajo(atajo, ahora);
    if (candidato.desde === rango.desde && candidato.hasta === rango.hasta) return atajo;
  }
  return null;
}

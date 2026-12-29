import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, contexto, siguiente) {
    try {
      return siguiente(specifier, contexto);
    } catch (error) {
      if (specifier.startsWith('.') && error.code === 'ERR_MODULE_NOT_FOUND') return siguiente(specifier + '.ts', contexto);
      throw error;
    }
  },
});
const {
  agruparPartes,
  avisoDeRecalculo,
  describirMovimiento,
  describirReparto,
  ordenarPersonas,
  resumirSaldos,
  textoDeInvitadosEnDeuda,
  textoDelReparto,
  textoDeSaldo,
} = await import('../src/comun/finanzas.ts');
const { tituloDeSalida } = await import('../src/comun/salida.ts');
const { problemaDelArchivo } = await import('../src/comun/comprobantes.ts');
const { formatearCuantoFalta } = await import('../src/comun/formato.ts');

const persona = (id, nombre, invitadoId = null, responsable = nombre) => ({
  id: invitadoId ? `i:${invitadoId}` : `p:${id}`,
  participacionId: id,
  invitadoId,
  usuarioId: id,
  nombre,
  responsable,
});
const contexto = {
  participacionActualId: 'eli',
  personas: [
    persona('eli', 'Elian Arman'),
    persona('agus', 'Agustina Ferreira'),
    persona('cami', 'Camila Duarte'),
    persona('cami', 'Tomás', 'tomas', 'Camila Duarte'),
  ],
  personasQueSalieron: [persona('leo', 'Leo Paz')],
};
const parte = (personaId, participacionId, montoCentesimos) => ({ personaId, participacionId, montoCentesimos });
const gasto = (cambios) => ({
  id: 'g',
  concepto: 'Nafta',
  montoCentesimos: 200000,
  pagadorId: 'p:eli',
  fechaRegistro: '2026-12-18T15:00:00Z',
  comprobante: null,
  partes: [
    parte('p:eli', 'eli', 50000),
    parte('p:agus', 'agus', 50000),
    parte('p:cami', 'cami', 50000),
    parte('i:tomas', 'cami', 50000),
  ],
  ...cambios,
});
const balance = (deudorId, acreedorId, montoCentesimos, invitados = []) => ({ deudorId, acreedorId, montoCentesimos, invitados });
const finanzas = (balances, totalGastadoCentesimos = 100) => ({ balances, totalGastadoCentesimos, opciones: contexto });

describe('CU34 – movimientos y saldos', () => {
  it('paso 4: un gasto propio muestra lo que deben los demás', () => {
    const vista = describirMovimiento({ tipo: 'gasto', gasto: gasto() }, contexto);
    assert.equal(vista.detalle, 'Pagaste $ 2.000 · entre 4');
    assert.deepEqual(vista.importe, { etiqueta: 'Te deben', montoCentesimos: 150000, tono: 'favor' });
  });
  it('paso 4: uno ajeno muestra lo que toca, y sin importe si no participa', () => {
    const ajeno = gasto({ pagadorId: 'p:leo' });
    const vista = describirMovimiento({ tipo: 'gasto', gasto: ajeno }, contexto);
    assert.equal(vista.detalle, 'Pagó Leo $ 2.000 · entre 4'); // ya salió, pero se lo sigue nombrando
    assert.deepEqual(vista.importe, { etiqueta: 'Te toca', montoCentesimos: 50000, tono: 'contra' });
    const sinMi = gasto({ pagadorId: 'i:tomas', partes: [parte('p:agus', 'agus', 200000)] });
    const vistaSinMi = describirMovimiento({ tipo: 'gasto', gasto: sinMi }, contexto);
    assert.equal(vistaSinMi.importe, null);
    assert.equal(vistaSinMi.detalle, 'Pagó Tomás, invitado de Camila $ 2.000 · para una persona');
  });
  it('RN7: el pago dice quién le pagó a quién', () => {
    const pago = {
      id: 'x',
      pagadorId: 'cami',
      receptorId: 'eli',
      montoCentesimos: 100,
      fechaRegistro: '2026-12-20T15:00:00Z',
      comprobante: {},
    };
    assert.equal(describirMovimiento({ tipo: 'pago', pago }, contexto).titulo, 'Camila te pagó');
    const mio = { ...pago, pagadorId: 'eli', receptorId: 'agus' };
    assert.equal(describirMovimiento({ tipo: 'pago', pago: mio }, contexto).titulo, 'Le pagaste a Agustina');
  });
  it('RN6: explica el recálculo', () => {
    const recalculo = { id: 'r', participacionId: 'leo', motivo: 'salida', gastosAfectados: 3, fecha: '2026-12-20T15:00:00Z' };
    const vista = describirMovimiento({ tipo: 'recalculo', recalculo }, contexto);
    assert.equal(vista.titulo, 'Leo salió');
    assert.equal(vista.detalle, 'Se volvieron a dividir 3 gastos de todos');
  });
  it('paso 5: separa los saldos propios de los ajenos y suma con signo', () => {
    const resumen = resumirSaldos([balance('cami', 'eli', 600), balance('eli', 'agus', 200), balance('cami', 'agus', 50)], 'eli');
    assert.equal(resumen.totalCentesimos, 400);
    assert.deepEqual(
      resumen.propios.map((saldo) => saldo.debo),
      [false, true],
    );
    assert.equal(resumen.ajenos.length, 1);
  });
  it('textoDeSaldo: distingue estar al día de tener saldos que se compensan', () => {
    assert.equal(textoDeSaldo(finanzas([balance('cami', 'eli', 70000)])).texto, 'Te deben $ 700');
    assert.equal(textoDeSaldo(finanzas([balance('eli', 'cami', 70000)])).texto, 'Debés $ 700');
    assert.equal(textoDeSaldo(finanzas([balance('cami', 'eli', 5), balance('eli', 'agus', 5)])).texto, 'Tenés saldos abiertos');
    assert.equal(textoDeSaldo(finanzas([])).texto, 'Estás al día');
    assert.equal(textoDeSaldo(finanzas([], 0)).texto, 'Sin gastos');
  });
  it('RN3: aclara qué invitados incluye una deuda, propia o ajena', () => {
    assert.equal(textoDeInvitadosEnDeuda(balance('cami', 'eli', 1, ['Tomás']), contexto), 'Incluye a Tomás, su invitado');
    assert.equal(
      textoDeInvitadosEnDeuda(balance('eli', 'cami', 1, ['Ana', 'Luis']), contexto),
      'Incluye a Ana y Luis, tus invitados',
    );
    assert.equal(textoDeInvitadosEnDeuda(balance('cami', 'eli', 1), contexto), null);
  });
  it('A1: distingue un gasto de todos de uno entre algunas personas', () => {
    assert.equal(textoDelReparto(gasto({ paraTodos: true })), 'Dividido entre todos los participantes (4)');
    assert.equal(textoDelReparto(gasto({ paraTodos: false })), 'Dividido entre 4 personas');
  });
  it('A1: el detalle junta la parte de cada uno con la de sus invitados, y primero va quien mira', () => {
    const partes = agruparPartes(gasto().partes, contexto);
    assert.deepEqual(
      partes.map((grupo) => grupo.participacionId),
      ['eli', 'agus', 'cami'],
    );
    assert.equal(partes[2].montoCentesimos, 100000);
    assert.equal(partes[2].detalle, 'Su parte $ 500 + Tomás, su invitado, $ 500');
  });
});

describe('CU23 – vista previa del reparto', () => {
  it('RN4: dice quién paga también por su invitado', () => {
    const reparto = describirReparto(gasto().partes, contexto);
    assert.equal(reparto.porPersona, '$ 500 cada uno');
    assert.deepEqual(reparto.notas, ['Camila paga $ 1.000: su parte y la de Tomás, su invitado.']);
  });
  it('ordena: primero quien mira, y cada invitado debajo de quien lo trae', () => {
    const personas = [contexto.personas[3], contexto.personas[2], contexto.personas[1], contexto.personas[0]];
    assert.deepEqual(
      ordenarPersonas({ ...contexto, personas }).map((persona) => persona.nombre),
      ['Elian Arman', 'Agustina Ferreira', 'Camila Duarte', 'Tomás'],
    );
  });
  it('RN6: si no da exacto, muestra entre cuánto y cuánto', () => {
    const reparto = describirReparto([parte('p:eli', 'eli', 34), parte('i:tomas', 'cami', 33)], contexto);
    assert.equal(reparto.porPersona, 'Entre $ 0,33 y $ 0,34 cada uno');
    assert.deepEqual(reparto.notas, ['Camila paga $ 0,33 por Tomás, su invitado.']);
  });
  it('RN8: una vez iniciada, salir no cambia el reparto', () => {
    assert.match(avisoDeRecalculo('programada'), /une o sale/);
    assert.doesNotMatch(avisoDeRecalculo('iniciada'), /sale/);
  });
  it('RN11: avisa antes de subir un archivo que la API rechazaría', () => {
    assert.equal(problemaDelArchivo({ type: 'image/png', size: 10 }), null);
    assert.match(problemaDelArchivo({ type: 'image/heic', size: 10 }), /JPG/);
    assert.match(problemaDelArchivo({ type: 'application/pdf', size: 6e6 }), /5 MB/);
  });
});

describe('CU12 – salir de la actividad', () => {
  it('el título dice si puede salir o qué falta', () => {
    const salida = { puedeSalir: false, gastosPorResolver: [], saldos: [{}] };
    assert.equal(tituloDeSalida(salida, 'Surf'), 'Todavía no podés salir');
    assert.equal(tituloDeSalida({ ...salida, gastosPorResolver: [{}] }, 'Surf'), 'Antes de salir');
    assert.equal(tituloDeSalida({ ...salida, puedeSalir: true }, 'Surf'), '¿Salir de Surf?');
  });
});

describe('CU09 – cuánto falta', () => {
  it('cuenta días de calendario en Uruguay, no períodos de 24 horas', () => {
    const ahora = new Date('2026-12-27T02:30:00Z'); // 26/12 a las 23:30 en Montevideo
    assert.equal(formatearCuantoFalta('2026-12-27T03:30:00Z', ahora), 'Es mañana');
    assert.equal(formatearCuantoFalta('2026-12-26T12:00:00Z', ahora), 'Es hoy');
    assert.equal(formatearCuantoFalta('2026-12-31T12:00:00Z', ahora), 'Faltan 5 días');
    assert.equal(formatearCuantoFalta('2026-12-19T12:00:00Z', ahora), 'Fue hace 7 días');
  });
});
